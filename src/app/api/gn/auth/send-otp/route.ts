import { NextResponse } from "next/server";
import {
  OWNER_EMAIL,
  OTP_TTL_MS,
  generateOtpCode,
  generateRandomHex,
  hashOtpCode,
  rtdbAuthFetch,
  sendOwnerOtpEmail,
  timingSafeEqualStr,
  type StoredOtpChallenge,
} from "@/lib/gn/owner-auth";
import { appendHistoryEvent } from "@/lib/gn/history-store";
import { fetchWithTimeout } from "@/lib/gn/resilience";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
};

const MAX_GATE_ATTEMPTS = 2;
const BASE_LOCKOUT_SEC = 10 * 60; // 10 minutes on strike 1
const LOCKOUT_MULTIPLIER = 20; // 20x on each repeat lockout (10m -> 200m -> 4000m)
const MAX_LOCKOUT_SEC = 30 * 24 * 60 * 60; // Cap at 30 days
const STRIKE_MEMORY_SEC = 30 * 24 * 60 * 60;

// Isolate-local fallback state when Upstash REST env vars are absent.
interface LocalGateState {
  fails: number;
  strikes: number;
  lockedUntil: number;
  updatedAt: number;
}
const localGateMap = new Map<string, LocalGateState>();

function getClientIp(request: Request): string {
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded) return forwarded;
  return "unknown";
}

function computeLockoutSec(strike: number): number {
  const exp = Math.max(0, strike - 1);
  const raw = BASE_LOCKOUT_SEC * Math.pow(LOCKOUT_MULTIPLIER, exp);
  return Math.min(MAX_LOCKOUT_SEC, Math.round(raw));
}

function getUpstashConfig(): { url: string; token: string } | null {
  const url = (process.env.UPSTASH_REDIS_REST_URL || "").trim().replace(/\/+$/, "");
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN || "").trim();
  if (!url || !token || url.startsWith("${")) return null;
  return { url, token };
}

async function upstashPipeline(
  cfg: { url: string; token: string },
  commands: string[][],
): Promise<Array<{ result?: unknown }>> {
  const res = await fetchWithTimeout(
    `${cfg.url}/pipeline`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(commands),
    },
    3000,
  );
  if (!res.ok) {
    throw new Error(`Upstash HTTP ${res.status}`);
  }
  return (await res.json()) as Array<{ result?: unknown }>;
}

function getLocalState(ip: string): LocalGateState {
  const now = Date.now();
  const existing = localGateMap.get(ip);
  if (!existing) {
    return { fails: 0, strikes: 0, lockedUntil: 0, updatedAt: now };
  }
  // Forget old strikes after 30 days of inactivity.
  if (now - existing.updatedAt > STRIKE_MEMORY_SEC * 1000 && existing.lockedUntil <= now) {
    localGateMap.delete(ip);
    return { fails: 0, strikes: 0, lockedUntil: 0, updatedAt: now };
  }
  return existing;
}

async function checkGateLock(ip: string): Promise<{
  locked: boolean;
  retryAfterSec: number;
  lockedUntil: number;
  strikes: number;
}> {
  const now = Date.now();
  const upstash = getUpstashConfig();
  if (upstash) {
    try {
      const res = await upstashPipeline(upstash, [
        ["GET", `gn:gate:lock:${ip}`],
        ["GET", `gn:gate:strikes:${ip}`],
      ]);
      const lockVal = Number(res?.[0]?.result ?? 0);
      const strikes = Number(res?.[1]?.result ?? 0);
      if (lockVal > now) {
        return {
          locked: true,
          retryAfterSec: Math.max(1, Math.ceil((lockVal - now) / 1000)),
          lockedUntil: lockVal,
          strikes: Math.max(1, strikes),
        };
      }
      return { locked: false, retryAfterSec: 0, lockedUntil: 0, strikes };
    } catch {
      // Fail safe to isolate-local state.
    }
  }

  const state = getLocalState(ip);
  if (state.lockedUntil > now) {
    return {
      locked: true,
      retryAfterSec: Math.max(1, Math.ceil((state.lockedUntil - now) / 1000)),
      lockedUntil: state.lockedUntil,
      strikes: Math.max(1, state.strikes),
    };
  }
  return { locked: false, retryAfterSec: 0, lockedUntil: 0, strikes: state.strikes };
}

async function recordGateFailure(ip: string): Promise<{
  locked: boolean;
  attemptsLeft: number;
  retryAfterSec: number;
  lockedUntil: number;
  strikes: number;
}> {
  const now = Date.now();
  const upstash = getUpstashConfig();

  if (upstash) {
    try {
      const failKey = `gn:gate:fails:${ip}`;
      const strikeKey = `gn:gate:strikes:${ip}`;
      const lockKey = `gn:gate:lock:${ip}`;

      const res = await upstashPipeline(upstash, [
        ["INCR", failKey],
        ["EXPIRE", failKey, String(BASE_LOCKOUT_SEC), "NX"],
        ["GET", strikeKey],
      ]);
      const fails = Number(res?.[0]?.result ?? 1);
      const prevStrikes = Number(res?.[2]?.result ?? 0);

      if (fails >= MAX_GATE_ATTEMPTS) {
        const nextStrikes = prevStrikes + 1;
        const lockoutSec = computeLockoutSec(nextStrikes);
        const lockedUntil = now + lockoutSec * 1000;
        await upstashPipeline(upstash, [
          ["SET", lockKey, String(lockedUntil), "EX", String(lockoutSec)],
          ["SET", strikeKey, String(nextStrikes), "EX", String(STRIKE_MEMORY_SEC)],
          ["DEL", failKey],
        ]);
        return {
          locked: true,
          attemptsLeft: 0,
          retryAfterSec: lockoutSec,
          lockedUntil,
          strikes: nextStrikes,
        };
      }

      return {
        locked: false,
        attemptsLeft: Math.max(0, MAX_GATE_ATTEMPTS - fails),
        retryAfterSec: 0,
        lockedUntil: 0,
        strikes: prevStrikes,
      };
    } catch {
      // Fail safe to isolate-local state.
    }
  }

  const state = getLocalState(ip);
  state.fails += 1;
  state.updatedAt = now;

  if (state.fails >= MAX_GATE_ATTEMPTS) {
    state.strikes += 1;
    state.fails = 0;
    const lockoutSec = computeLockoutSec(state.strikes);
    state.lockedUntil = now + lockoutSec * 1000;
    localGateMap.set(ip, state);
    return {
      locked: true,
      attemptsLeft: 0,
      retryAfterSec: lockoutSec,
      lockedUntil: state.lockedUntil,
      strikes: state.strikes,
    };
  }

  localGateMap.set(ip, state);
  return {
    locked: false,
    attemptsLeft: Math.max(0, MAX_GATE_ATTEMPTS - state.fails),
    retryAfterSec: 0,
    lockedUntil: 0,
    strikes: state.strikes,
  };
}

async function clearGateState(ip: string): Promise<void> {
  localGateMap.delete(ip);
  const upstash = getUpstashConfig();
  if (upstash) {
    await upstashPipeline(upstash, [
      ["DEL", `gn:gate:fails:${ip}`],
      ["DEL", `gn:gate:strikes:${ip}`],
      ["DEL", `gn:gate:lock:${ip}`],
    ]).catch(() => {});
  }
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function verifyGatePassword(
  provided: string,
): Promise<"ok" | "invalid" | "unconfigured"> {
  const expectedRaw = (process.env.OWNER_GATE_PASSWORD || "").trim();
  if (!expectedRaw || expectedRaw.startsWith("${")) {
    return "unconfigured";
  }

  const candidateRaw = provided.trim();
  if (!candidateRaw) return "invalid";

  // Constant-time SHA-256 comparison; accepts either exact string or digits-only form.
  const expectedDigits = expectedRaw.replace(/\D/g, "");
  const candidateDigits = candidateRaw.replace(/\D/g, "");

  const [expectedHash, candidateHash, expectedDigitHash, candidateDigitHash] =
    await Promise.all([
      sha256Hex(expectedRaw),
      sha256Hex(candidateRaw),
      sha256Hex(expectedDigits),
      sha256Hex(candidateDigits),
    ]);

  const exactMatch = timingSafeEqualStr(expectedHash, candidateHash);
  const digitsMatch =
    expectedDigits.length >= 6 &&
    candidateDigits.length === expectedDigits.length &&
    timingSafeEqualStr(expectedDigitHash, candidateDigitHash);

  return exactMatch || digitsMatch ? "ok" : "invalid";
}

const GATE_LOCK_COOKIE = "gn_gate_lock_until";

function lockedResponse(retryAfterSec: number, lockedUntil: number) {
  const response = NextResponse.json(
    {
      ok: false,
      locked: true,
      error: "Rate limited for security. Please try again after some time.",
    },
    {
      status: 429,
      headers: NO_STORE_HEADERS,
    },
  );
  response.cookies.set(GATE_LOCK_COOKIE, String(lockedUntil), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: retryAfterSec,
  });
  return response;
}

export async function POST(request: Request) {
  let requestedEmail = OWNER_EMAIL;
  let gatePassword = "";

  try {
    const text = await request.text();
    if (text.trim()) {
      const body = JSON.parse(text) as {
        email?: string;
        gatePassword?: string;
      };
      if (typeof body.email === "string" && body.email.trim()) {
        requestedEmail = body.email.trim().toLowerCase();
      }
      if (typeof body.gatePassword === "string") {
        gatePassword = body.gatePassword;
      }
    }
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  if (requestedEmail !== OWNER_EMAIL) {
    return NextResponse.json(
      { ok: false, error: "Only the authorized owner email can sign in." },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const ip = getClientIp(request);

  // Fail fast if IP is already locked — zero DB/email calls.
  const existingLock = await checkGateLock(ip);
  if (existingLock.locked) {
    return lockedResponse(existingLock.retryAfterSec, existingLock.lockedUntil);
  }

  // Verify personal gate password BEFORE touching RTDB or burning email quota.
  const gateCheck = await verifyGatePassword(gatePassword);
  if (gateCheck === "unconfigured") {
    return NextResponse.json(
      {
        ok: false,
        error: "Owner gate password is not configured on the server.",
      },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }

  if (gateCheck === "invalid") {
    const failure = await recordGateFailure(ip);
    if (failure.locked) {
      await appendHistoryEvent({
        category: "auth",
        action: "gate_locked",
        status: "error",
        summary: `Security lockout triggered (strike ${failure.strikes})`,
        detail: "2 failed personal password attempts.",
        meta: { strike: failure.strikes },
      });
      return lockedResponse(failure.retryAfterSec, failure.lockedUntil);
    }
    await appendHistoryEvent({
      category: "auth",
      action: "gate_failed",
      status: "warn",
      summary: `Incorrect personal password (${failure.attemptsLeft} attempt left)`,
    });
    return NextResponse.json(
      {
        ok: false,
        locked: false,
        attemptsLeft: failure.attemptsLeft,
        error: `Incorrect personal password. ${failure.attemptsLeft} attempt${failure.attemptsLeft === 1 ? "" : "s"} left.`,
      },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  // Reset attempt & strike counters on valid owner password.
  await clearGateState(ip);

  const otp = generateOtpCode();
  const salt = generateRandomHex(12);
  const challengeId = `gn_otp_${Date.now()}_${generateRandomHex(6)}`;
  const otpHash = await hashOtpCode(otp, salt, challengeId);
  const now = Date.now();

  const challenge: StoredOtpChallenge = {
    email: OWNER_EMAIL,
    otpHash,
    salt,
    attempts: 0,
    createdAt: now,
    expiresAt: now + OTP_TTL_MS,
  };

  try {
    const storeRes = await rtdbAuthFetch(
      `/newsletter/auth_challenges/${challengeId}.json`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(challenge),
      },
    );
    if (!storeRes.ok) {
      return NextResponse.json(
        { ok: false, error: `Could not create challenge (HTTP ${storeRes.status}).` },
        { status: 502, headers: NO_STORE_HEADERS },
      );
    }
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error ? error.message : "Database unavailable.",
      },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }

  const sendResult = await sendOwnerOtpEmail(otp);
  if (!sendResult.ok) {
    await rtdbAuthFetch(`/newsletter/auth_challenges/${challengeId}.json`, {
      method: "DELETE",
    }).catch(() => {});
    return NextResponse.json(
      {
        ok: false,
        error: sendResult.error || "Could not deliver verification code.",
      },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }

  await appendHistoryEvent({
    category: "auth",
    action: "otp_sent",
    status: "ok",
    summary: "Owner OTP verification code dispatched",
    meta: { ...(sendResult.provider ? { provider: sendResult.provider } : {}) },
  });

  const [local, domain] = OWNER_EMAIL.split("@");
  const maskedEmail = `${local.slice(0, 2)}${"•".repeat(Math.max(4, local.length - 2))}@${domain}`;

  const response = NextResponse.json(
    {
      ok: true,
      challengeId,
      maskedEmail,
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
    },
    { status: 200, headers: NO_STORE_HEADERS },
  );
  response.cookies.set(GATE_LOCK_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
