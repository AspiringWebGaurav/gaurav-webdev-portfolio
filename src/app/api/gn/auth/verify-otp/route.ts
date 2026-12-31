import { NextResponse } from "next/server";
import { appendHistoryEvent } from "@/lib/gn/history-store";
import {
  MAX_OTP_ATTEMPTS,
  OWNER_EMAIL,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  hashOtpCode,
  rtdbAuthFetch,
  signOwnerSession,
  timingSafeEqualStr,
  type StoredOtpChallenge,
} from "@/lib/gn/owner-auth";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
};

export async function POST(request: Request) {
  let challengeId = "";
  let code = "";

  try {
    const body = (await request.json()) as {
      challengeId?: string;
      code?: string;
    };
    challengeId =
      typeof body.challengeId === "string" ? body.challengeId.trim() : "";
    code = typeof body.code === "string" ? body.code.replace(/\D/g, "") : "";
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  if (!challengeId || code.length !== 6) {
    return NextResponse.json(
      { ok: false, error: "Enter the 6-digit verification code." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const path = `/newsletter/auth_challenges/${encodeURIComponent(challengeId)}.json`;

  try {
    const readRes = await rtdbAuthFetch(path, { method: "GET" });
    if (!readRes.ok) {
      return NextResponse.json(
        { ok: false, error: "Could not verify code right now." },
        { status: 502, headers: NO_STORE_HEADERS },
      );
    }

    const challenge = (await readRes.json()) as StoredOtpChallenge | null;
    if (!challenge || challenge.email !== OWNER_EMAIL) {
      return NextResponse.json(
        { ok: false, error: "Code expired or not found. Request a new code." },
        { status: 401, headers: NO_STORE_HEADERS },
      );
    }

    if (Date.now() > challenge.expiresAt) {
      await rtdbAuthFetch(path, { method: "DELETE" }).catch(() => {});
      return NextResponse.json(
        { ok: false, error: "Verification code expired. Request a new one." },
        { status: 401, headers: NO_STORE_HEADERS },
      );
    }

    const nextAttempts = (challenge.attempts ?? 0) + 1;
    if (nextAttempts > MAX_OTP_ATTEMPTS) {
      await rtdbAuthFetch(path, { method: "DELETE" }).catch(() => {});
      return NextResponse.json(
        { ok: false, error: "Too many failed attempts. Request a new code." },
        { status: 429, headers: NO_STORE_HEADERS },
      );
    }

    const candidateHash = await hashOtpCode(code, challenge.salt, challengeId);
    if (!timingSafeEqualStr(candidateHash, challenge.otpHash)) {
      await rtdbAuthFetch(path, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attempts: nextAttempts }),
      }).catch(() => {});
      const left = Math.max(0, MAX_OTP_ATTEMPTS - nextAttempts);
      return NextResponse.json(
        {
          ok: false,
          error: `Incorrect code. ${left} attempt${left === 1 ? "" : "s"} left.`,
        },
        { status: 401, headers: NO_STORE_HEADERS },
      );
    }

    // Consume challenge on success
    await rtdbAuthFetch(path, { method: "DELETE" }).catch(() => {});

    const sessionToken = await signOwnerSession(OWNER_EMAIL);
    await appendHistoryEvent({
      category: "auth",
      action: "auth_login",
      status: "ok",
      summary: "Owner signed in to GN Console",
    });
    const response = NextResponse.json(
      { ok: true },
      { status: 200, headers: NO_STORE_HEADERS },
    );
    response.cookies.set(SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
    });
    return response;
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error ? error.message : "Verification failed.",
      },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }
}
