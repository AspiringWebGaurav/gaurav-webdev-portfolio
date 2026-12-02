import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_MAX_AGE_SECONDS,
  DOWNEX_SESSION_MAX_AGE_SECONDS,
} from "@/lib/admin/constants";
import {
  createAdminSessionPayload,
  getVerifiedAdminSessionFromRequest,
  isAuthorizedAdminEmail,
  signAdminSession,
  verifyAdminSession,
} from "@/lib/admin/auth";
import { rtdbDataSource } from "@/lib/admin/datasource/rtdb";
import { getAdminDb } from "@/lib/admin/firebase-admin";
import { dispatchDownexAdminOtpEmail } from "@/lib/email/downex-otp";
import { getSharedCookieDomain } from "@/lib/theme/cookie";
import {
  filterActiveNotices,
  normalizeNotices,
  resolveModeMeta,
  sanitizeColor,
  sanitizeNoticeSpeed,
  sanitizeTone,
  stripDuplicateNoticePrefix,
  type MarqueeNotice,
  type MarqueeNoticeDirection,
} from "@/lib/downex/notices";
import {
  ECOSYSTEM_APPS,
  type EcosystemAppKey,
  isValidAppHwid,
  normalizeAppHwid,
  normalizeAppMachinesMap,
} from "./app-admin";
import {
  createAppAdminSseResponse,
  createAppClientSseResponse,
  markClientPresenceSynced,
} from "./sse-hub";

const CLIENT_CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, Cache-Control",
};

function isLocalRequestHost(req: NextRequest): boolean {
  const host = req.headers.get("host") || req.nextUrl.host || "";
  return (
    host.includes("localhost") ||
    host.includes("127.0.0.1") ||
    process.env.NODE_ENV !== "production"
  );
}

function getOtpSecret(appKey: EcosystemAppKey): string {
  return (
    process.env.ADMIN_OTP_SECRET ||
    process.env.ADMIN_SESSION_SECRET ||
    process.env.FIREBASE_ADMIN_PRIVATE_KEY ||
    ECOSYSTEM_APPS[appKey].otpSecretFallback
  );
}

export function computeAppOtpHmac(
  otp: string,
  salt: string,
  appKey: EcosystemAppKey
): string {
  return crypto
    .createHmac("sha256", getOtpSecret(appKey))
    .update(`${otp.trim()}_${salt.trim()}`)
    .digest("hex");
}

function constantTimeCompare(a: string, b: string): boolean {
  try {
    const bufA = Buffer.from(a, "hex");
    const bufB = Buffer.from(b, "hex");
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

function extractClientIp(req: NextRequest): string {
  return (
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

function setAppSessionCookie(
  response: NextResponse,
  req: NextRequest,
  appKey: EcosystemAppKey,
  signedToken: string
) {
  const cfg = ECOSYSTEM_APPS[appKey];
  const host = req.headers.get("host") || req.nextUrl.host || "";
  const isSecure = process.env.NODE_ENV === "production" && !isLocalRequestHost(req);
  const cookieDomain = getSharedCookieDomain(host);

  const appCookieOpts: {
    name: string;
    value: string;
    httpOnly: boolean;
    secure: boolean;
    sameSite: "lax";
    maxAge: number;
    path: string;
    domain?: string;
  } = {
    name: cfg.cookieName,
    value: signedToken,
    httpOnly: true,
    secure: isSecure,
    sameSite: "lax",
    maxAge: DOWNEX_SESSION_MAX_AGE_SECONDS,
    path: "/",
  };
  if (cookieDomain) appCookieOpts.domain = cookieDomain;
  response.cookies.set(appCookieOpts);
}

// ============================================================================
// Desktop Client Telemetry, Attestation & Real-time SSE
// ============================================================================

export function handleAppAttestOptions() {
  return new NextResponse(null, {
    status: 204,
    headers: CLIENT_CORS_HEADERS,
  });
}

export async function handleAppAttestPost(
  req: NextRequest,
  appKey: EcosystemAppKey
) {
  const cfg = ECOSYSTEM_APPS[appKey];
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const hwid = normalizeAppHwid(typeof body.hwid === "string" ? body.hwid : "");

    if (!isValidAppHwid(appKey, hwid)) {
      return NextResponse.json(
        { status: "error", error: "Invalid hardware ID" },
        { status: 400, headers: CLIENT_CORS_HEADERS }
      );
    }

    const machinePath = `${cfg.rtdbBase}/machines/${hwid}`;
    const noticesPath = `${cfg.rtdbBase}/notices`;

    const [existing, rawNotices] = await Promise.all([
      rtdbDataSource.getValue<Record<string, unknown>>(machinePath),
      rtdbDataSource.getValue<Record<string, unknown>>(noticesPath),
    ]);

    const now = Date.now();
    const isBanned = existing?.is_banned === true;
    const banReason =
      typeof existing?.ban_reason === "string" ? existing.ban_reason : undefined;
    const clientIp = extractClientIp(req);

    const resolvedIp =
      clientIp !== "unknown"
        ? clientIp
        : (existing?.last_ip as string | undefined) || "unknown";
    const resolvedVersion =
      typeof body.version === "string" && body.version.trim()
        ? body.version.trim()
        : (existing?.version as string | undefined) || "0.0.1";
    const resolvedOs =
      typeof body.os === "string" && body.os.trim()
        ? body.os.trim()
        : (existing?.os as string | undefined) || "Windows 11 x64";
    const existingLastSeen = Number(existing?.last_seen || 0);
    const shouldWriteMachine =
      !existing ||
      existing.hwid !== hwid ||
      existing.version !== resolvedVersion ||
      existing.os !== resolvedOs ||
      existing.last_ip !== resolvedIp ||
      Boolean(existing.is_banned) !== isBanned ||
      (existing.ban_reason || null) !== (banReason || null) ||
      existing.is_connected !== true ||
      now - existingLastSeen >= 600_000;

    if (shouldWriteMachine) {
      const payload: Record<string, unknown> = {
        hwid,
        version: resolvedVersion,
        os: resolvedOs,
        first_seen: Number(existing?.first_seen || now),
        last_seen: now,
        last_ip: resolvedIp,
        is_banned: isBanned,
        is_connected: true,
        ban_reason: banReason || null,
      };
      await rtdbDataSource.setValue(machinePath, payload);
    }

    // Seed shared SSE presence cache so immediate EventSource connection skips redundant RTDB reads
    markClientPresenceSynced(cfg.rtdbBase, hwid, resolvedIp);

    const notices = filterActiveNotices(normalizeNotices(rawNotices));

    return NextResponse.json(
      {
        status: "ok",
        hwid,
        is_banned: isBanned,
        reason: banReason,
        notices,
        timestamp: now,
      },
      { headers: CLIENT_CORS_HEADERS }
    );
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to attest device";
    return NextResponse.json(
      { status: "error", error: message },
      { status: 500, headers: CLIENT_CORS_HEADERS }
    );
  }
}

export async function handleAppClientStream(
  req: NextRequest,
  rawHwid: string,
  appKey: EcosystemAppKey
) {
  const cfg = ECOSYSTEM_APPS[appKey];
  const hwid = normalizeAppHwid(rawHwid);

  if (!isValidAppHwid(appKey, hwid)) {
    return NextResponse.json(
      { error: "Invalid hardware ID" },
      { status: 400, headers: CLIENT_CORS_HEADERS }
    );
  }

  return createAppClientSseResponse(getAdminDb(), {
    hwid,
    rtdbBase: cfg.rtdbBase,
    clientIp: extractClientIp(req),
    corsHeaders: CLIENT_CORS_HEADERS,
    includeMachineStatusEvent: true,
    onSignalAbort: req.signal,
  });
}

// ============================================================================
// OTP Login & Session Management
// ============================================================================

export async function handleAppOtpSendPost(
  req: NextRequest,
  appKey: EcosystemAppKey
) {
  const cfg = ECOSYSTEM_APPS[appKey];
  try {
    const body = (await req.json().catch(() => ({}))) as { email?: string };
    const email = (body.email || "").trim().toLowerCase();

    if (!email || !isAuthorizedAdminEmail(email)) {
      return NextResponse.json(
        { success: false, error: "Access Denied. Unauthorized admin email." },
        { status: 403 }
      );
    }

    const otp = crypto.randomInt(100000, 999999).toString();
    const salt = crypto.randomBytes(16).toString("hex");
    const otpHash = computeAppOtpHmac(otp, salt, appKey);
    const now = Date.now();
    const expiresAt = now + 5 * 60 * 1000;
    const challengeId = `${cfg.challengePrefix}${crypto.randomUUID()}`;

    await rtdbDataSource.setValue(`${cfg.rtdbBase}/auth_challenges/${challengeId}`, {
      challengeId,
      email,
      otpHash,
      salt,
      attempts: 0,
      createdAt: now,
      expiresAt,
      isConsumed: false,
      clientIp: extractClientIp(req),
      userAgent: req.headers.get("user-agent") || "unknown",
    });

    await dispatchDownexAdminOtpEmail({
      email,
      otp,
      clientIp: extractClientIp(req),
      userAgent: req.headers.get("user-agent") || "unknown",
      expiresMinutes: 5,
      appTitle: cfg.appTitle,
      brandSlug: cfg.brandSlug,
      panelName: cfg.panelName,
      portalHost: cfg.portalHost,
      tagPrefix: cfg.tagPrefix,
    });

    return NextResponse.json({
      success: true,
      challengeId,
      message: "Verification code dispatched securely.",
      expiresAt,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to dispatch code";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function handleAppOtpVerifyPost(
  req: NextRequest,
  appKey: EcosystemAppKey
) {
  const cfg = ECOSYSTEM_APPS[appKey];
  try {
    const body = (await req.json().catch(() => ({}))) as {
      challengeId?: string;
      otp?: string;
    };
    const challengeId = (body.challengeId || "").trim();
    const suppliedOtp = (body.otp || "").trim();

    if (!challengeId || !suppliedOtp || suppliedOtp.length !== 6) {
      return NextResponse.json(
        { success: false, error: "Please enter the complete 6-digit code." },
        { status: 400 }
      );
    }

    const challengePath = `${cfg.rtdbBase}/auth_challenges/${challengeId}`;
    const challenge = await rtdbDataSource.getValue<Record<string, unknown>>(challengePath);

    if (!challenge) {
      return NextResponse.json(
        {
          success: false,
          error: "Verification session not found or expired. Please request a new code.",
        },
        { status: 404 }
      );
    }

    if (challenge.isConsumed === true) {
      return NextResponse.json(
        {
          success: false,
          error: "This verification code has already been used. Please request a new one.",
        },
        { status: 400 }
      );
    }

    if (Date.now() > Number(challenge.expiresAt || 0)) {
      return NextResponse.json(
        {
          success: false,
          error: "Verification code has expired. Please request a new code.",
        },
        { status: 400 }
      );
    }

    const salt = String(challenge.salt || "");
    const expectedHash = String(challenge.otpHash || "");
    const computedHash = computeAppOtpHmac(suppliedOtp, salt, appKey);

    if (!constantTimeCompare(computedHash, expectedHash)) {
      const nextAttempts = Number(challenge.attempts || 0) + 1;
      const exhausted = nextAttempts >= 3;
      await rtdbDataSource.setValue(challengePath, {
        ...challenge,
        attempts: nextAttempts,
        isConsumed: exhausted,
      });

      return NextResponse.json(
        {
          success: false,
          error: exhausted
            ? "Too many incorrect attempts. Please request a new verification code."
            : `Incorrect verification code. ${Math.max(0, 3 - nextAttempts)} attempts remaining.`,
        },
        { status: 400 }
      );
    }

    await rtdbDataSource.setValue(challengePath, {
      ...challenge,
      isConsumed: true,
      consumedAt: Date.now(),
    });

    const email = String(challenge.email || "");
    const session = createAdminSessionPayload(email, undefined, "Gaurav Patil");
    const signedSessionToken = await signAdminSession(session);

    const response = NextResponse.json({
      success: true,
      session,
      token: signedSessionToken,
    });

    setAppSessionCookie(response, req, appKey, signedSessionToken);

    const host = req.headers.get("host") || req.nextUrl.host || "";
    const cookieDomain = getSharedCookieDomain(host);
    const isSecure = process.env.NODE_ENV === "production" && !isLocalRequestHost(req);
    response.cookies.set({
      name: ADMIN_COOKIE_NAME,
      value: signedSessionToken,
      httpOnly: true,
      secure: isSecure,
      sameSite: "lax",
      maxAge: ADMIN_SESSION_MAX_AGE_SECONDS,
      path: "/",
      ...(cookieDomain ? { domain: cookieDomain } : {}),
    });

    return response;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to verify code";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function handleAppAdminSessionGet(
  req: NextRequest,
  appKey: EcosystemAppKey
) {
  const session = await getVerifiedAdminSessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { authenticated: false, session: null },
      { status: 401 }
    );
  }

  const freshToken = await signAdminSession(session);
  const response = NextResponse.json({
    authenticated: true,
    session,
    token: freshToken,
  });

  setAppSessionCookie(response, req, appKey, freshToken);
  return response;
}

export async function handleAppAdminSessionPost(
  req: NextRequest,
  appKey: EcosystemAppKey
) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      email?: string;
      name?: string;
      avatar?: string;
    };
    const email = (body.email || "").trim().toLowerCase();

    if (!email || !isAuthorizedAdminEmail(email)) {
      return NextResponse.json(
        { error: "Unauthorized email identity" },
        { status: 401 }
      );
    }

    const session = createAdminSessionPayload(email, body.avatar, body.name);
    const signed = await signAdminSession(session);

    const response = NextResponse.json({
      success: true,
      session,
      token: signed,
    });

    setAppSessionCookie(response, req, appKey, signed);
    return response;
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Session establishment failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function handleAppAdminSessionDelete(
  req: NextRequest,
  appKey: EcosystemAppKey
) {
  const cfg = ECOSYSTEM_APPS[appKey];
  const host = req.headers.get("host") || req.nextUrl.host || "";
  const cookieDomain = getSharedCookieDomain(host);
  const response = NextResponse.json({ success: true, message: "Logged out." });

  for (const name of [cfg.cookieName, ADMIN_COOKIE_NAME]) {
    response.cookies.delete(name);
    response.cookies.set({
      name,
      value: "",
      maxAge: 0,
      path: "/",
      ...(cookieDomain ? { domain: cookieDomain } : {}),
    });
  }

  return response;
}

export async function handleAppAdminAuthCallbackGet(
  req: NextRequest,
  appKey: EcosystemAppKey
) {
  const cfg = ECOSYSTEM_APPS[appKey];
  const token = req.nextUrl.searchParams.get("token");
  const isLocalHost = isLocalRequestHost(req);
  const destinationUrl = new URL(
    isLocalHost ? `http://${cfg.localHost}/admin` : `https://${cfg.portalHost}/admin`
  );

  if (!token) {
    destinationUrl.searchParams.set("auth_error", "missing_token");
    return NextResponse.redirect(destinationUrl);
  }

  const verified = await verifyAdminSession(token);
  if (!verified) {
    destinationUrl.searchParams.set("auth_error", "invalid_token");
    return NextResponse.redirect(destinationUrl);
  }

  const response = NextResponse.redirect(destinationUrl);
  setAppSessionCookie(response, req, appKey, token);
  return response;
}

// ============================================================================
// Admin Management APIs (Machines, Directives, Notices, Stream)
// ============================================================================

export async function handleAppAdminMachinesGet(
  req: NextRequest,
  appKey: EcosystemAppKey
) {
  const cfg = ECOSYSTEM_APPS[appKey];
  try {
    const adminSession = await getVerifiedAdminSessionFromRequest(req);
    if (!adminSession) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const machinesMap =
      (await rtdbDataSource.getValue<Record<string, Record<string, unknown>>>(
        `${cfg.rtdbBase}/machines`
      )) || {};

    const machines = normalizeAppMachinesMap(appKey, machinesMap);
    const response = NextResponse.json({
      success: true,
      count: machines.length,
      machines,
    });
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    return response;
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch machines";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function handleAppAdminDirectivePost(
  req: NextRequest,
  appKey: EcosystemAppKey
) {
  const cfg = ECOSYSTEM_APPS[appKey];
  try {
    const adminSession = await getVerifiedAdminSessionFromRequest(req);
    if (!adminSession) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json().catch(() => ({}))) as {
      hwid?: string;
      action?: string;
      reason?: string;
    };
    const hwid = normalizeAppHwid(body.hwid);
    const action = (body.action || "").trim().toUpperCase();
    const reason = (body.reason || "").trim() || "Violates Terms of Use";

    if (!hwid || !isValidAppHwid(appKey, hwid)) {
      return NextResponse.json({ error: "Invalid or missing hwid" }, { status: 400 });
    }

    const isBan = action === "BAN";
    const machinePath = `${cfg.rtdbBase}/machines/${hwid}`;
    const existing = await rtdbDataSource.getValue<Record<string, unknown>>(machinePath);

    if (existing) {
      existing.is_banned = isBan;
      if (isBan) {
        existing.ban_reason = reason;
      } else {
        delete existing.ban_reason;
      }
      await rtdbDataSource.setValue(machinePath, existing);
    } else {
      const now = Date.now();
      const newMachine: Record<string, unknown> = {
        hwid,
        version: "0.0.1",
        os: "Windows 11 x64",
        first_seen: now,
        last_seen: now,
        is_banned: isBan,
      };
      if (isBan && reason) {
        newMachine.ban_reason = reason;
      }
      await rtdbDataSource.setValue(machinePath, newMachine);
    }

    const directivePath = `${cfg.rtdbBase}/directives/${hwid}`;
    const directivePayload: Record<string, unknown> = {
      task_id: `${cfg.key}-dir-${Date.now()}`,
      action: isBan ? "hardware_ban" : "hardware_unban",
      target_hwid: hwid,
      timestamp: Date.now(),
    };
    if (isBan && reason) {
      directivePayload.reason = reason;
    }

    await rtdbDataSource.setValue(directivePath, directivePayload);

    const gphostApiKey =
      process.env.GPHOST_API_KEY || process.env.VITE_GPHOST_API_KEY;
    if (gphostApiKey) {
      try {
        await fetch(`https://gphost.eu.cc/api/v1/releases/${cfg.slug}/events/dispatch`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${gphostApiKey}`,
          },
          body: JSON.stringify({
            type: "remote_directive",
            target_hwid: hwid,
            task: directivePayload,
          }),
        });
      } catch (gphostErr) {
        console.warn(`[${cfg.displayName} Directive] GPHost relay note:`, gphostErr);
      }
    }

    return NextResponse.json({
      success: true,
      hwid,
      action: isBan ? "BANNED" : "UNBANNED",
      directive: directivePayload,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to dispatch directive";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function handleAppAdminNoticesGet(
  req: NextRequest,
  appKey: EcosystemAppKey
) {
  const cfg = ECOSYSTEM_APPS[appKey];
  try {
    const adminSession = await getVerifiedAdminSessionFromRequest(req);
    if (!adminSession) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rawMap =
      (await rtdbDataSource.getValue<Record<string, unknown>>(
        `${cfg.rtdbBase}/notices`
      )) || {};
    const notices = normalizeNotices(rawMap);
    return NextResponse.json({ notices });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch notices";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function handleAppAdminNoticesPost(
  req: NextRequest,
  appKey: EcosystemAppKey
) {
  const cfg = ECOSYSTEM_APPS[appKey];
  const noticesPath = `${cfg.rtdbBase}/notices`;
  try {
    const adminSession = await getVerifiedAdminSessionFromRequest(req);
    if (!adminSession) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const rawText = typeof body.text === "string" ? body.text.trim() : "";
    if (!rawText) {
      return NextResponse.json({ error: "Notice text is required" }, { status: 400 });
    }

    const tone = sanitizeTone(body.tone);
    const meta = resolveModeMeta({
      tone,
      modeLabel: typeof body.modeLabel === "string" ? body.modeLabel : undefined,
      modeColor: body.modeColor ? sanitizeColor(body.modeColor) : undefined,
    });
    const text = stripDuplicateNoticePrefix(rawText, meta.label, tone);
    if (!text) {
      return NextResponse.json({ error: "Notice text is required" }, { status: 400 });
    }

    const direction: MarqueeNoticeDirection = body.direction === "rtl" ? "rtl" : "ltr";
    const speed = sanitizeNoticeSpeed(body.speed);
    const showCountdown = body.showCountdown === true;

    const now = Date.now();
    let expiresAt: number | null = null;
    if (typeof body.expiresAt === "number" && Number.isFinite(body.expiresAt)) {
      expiresAt = body.expiresAt;
    } else if (typeof body.durationMs === "number" && body.durationMs > 0) {
      expiresAt = now + body.durationMs;
    }

    const id = `notice_${now}_${crypto.randomBytes(4).toString("hex")}`;
    const notice: MarqueeNotice = {
      id,
      text,
      tone,
      modeLabel: meta.label,
      modeColor: meta.color,
      direction,
      speed,
      showCountdown,
      active: true,
      createdAt: now,
      updatedAt: now,
      expiresAt,
    };

    await rtdbDataSource.setValue(`${noticesPath}/${id}`, notice);
    return NextResponse.json({ success: true, notice });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to publish notice";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function handleAppAdminNoticesPatch(
  req: NextRequest,
  appKey: EcosystemAppKey
) {
  const cfg = ECOSYSTEM_APPS[appKey];
  const noticesPath = `${cfg.rtdbBase}/notices`;
  try {
    const adminSession = await getVerifiedAdminSessionFromRequest(req);
    if (!adminSession) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const id = typeof body.id === "string" ? body.id.trim() : "";
    if (!id) {
      return NextResponse.json({ error: "Missing notice id" }, { status: 400 });
    }

    const existing = await rtdbDataSource.getValue<MarqueeNotice>(`${noticesPath}/${id}`);
    if (!existing) {
      return NextResponse.json({ error: "Notice not found" }, { status: 404 });
    }

    const nextTone = body.tone ? sanitizeTone(body.tone) : existing.tone;
    const meta = resolveModeMeta({
      tone: nextTone,
      modeLabel:
        typeof body.modeLabel === "string" ? body.modeLabel : existing.modeLabel,
      modeColor: body.modeColor
        ? sanitizeColor(body.modeColor)
        : existing.modeColor,
    });
    const rawText =
      typeof body.text === "string" && body.text.trim()
        ? body.text.trim()
        : existing.text;
    const cleanText =
      stripDuplicateNoticePrefix(rawText, meta.label, nextTone) || existing.text;

    const updated: MarqueeNotice = {
      ...existing,
      id,
      text: cleanText,
      tone: nextTone,
      modeLabel: meta.label,
      modeColor: meta.color,
      direction:
        body.direction === "rtl" || body.direction === "ltr"
          ? body.direction
          : existing.direction,
      speed:
        body.speed !== undefined
          ? sanitizeNoticeSpeed(body.speed)
          : sanitizeNoticeSpeed(existing.speed),
      showCountdown:
        typeof body.showCountdown === "boolean"
          ? body.showCountdown
          : existing.showCountdown,
      active: typeof body.active === "boolean" ? body.active : existing.active,
      expiresAt:
        body.expiresAt === null || typeof body.expiresAt === "number"
          ? body.expiresAt
          : existing.expiresAt,
      updatedAt: Date.now(),
    };

    await rtdbDataSource.setValue(`${noticesPath}/${id}`, updated);
    return NextResponse.json({ success: true, notice: updated });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to update notice";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function handleAppAdminNoticesDelete(
  req: NextRequest,
  appKey: EcosystemAppKey
) {
  const cfg = ECOSYSTEM_APPS[appKey];
  const noticesPath = `${cfg.rtdbBase}/notices`;
  try {
    const adminSession = await getVerifiedAdminSessionFromRequest(req);
    if (!adminSession) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let id = req.nextUrl.searchParams.get("id")?.trim() || "";
    if (!id) {
      const body = (await req.json().catch(() => ({}))) as { id?: string };
      id = typeof body.id === "string" ? body.id.trim() : "";
    }

    if (!id) {
      return NextResponse.json({ error: "Missing notice id" }, { status: 400 });
    }

    await rtdbDataSource.setValue(`${noticesPath}/${id}`, null);
    return NextResponse.json({ success: true, id });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to delete notice";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function handleAppAdminStreamGet(
  req: NextRequest,
  appKey: EcosystemAppKey
) {
  const cfg = ECOSYSTEM_APPS[appKey];
  const session = await getVerifiedAdminSessionFromRequest(req);
  if (!session) {
    return new NextResponse(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  return createAppAdminSseResponse(getAdminDb(), {
    appKey,
    rtdbBase: cfg.rtdbBase,
    onSignalAbort: req.signal,
  });
}
