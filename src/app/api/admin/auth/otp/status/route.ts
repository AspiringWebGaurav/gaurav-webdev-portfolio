import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_OTP_COOKIE_NAME,
  ADMIN_SESSION_MAX_AGE_SECONDS,
  OTP_RESEND_COOLDOWN_MS,
  OTP_MAX_RESENDS,
  OTP_MAX_ATTEMPTS,
} from "@/lib/admin/constants";
import {
  createAdminSessionPayload,
  signAdminSession,
  type AuthStatusApiResponse,
} from "@/lib/admin/auth";
import { otpService } from "@/lib/admin/services/otp.service";
import { getRequestContext } from "@/lib/api/context";
import { getSharedCookieDomain } from "@/lib/theme/cookie";

export const dynamic = "force-dynamic";

const PRIVATE_NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
} as const;

export async function GET(request: NextRequest): Promise<NextResponse<AuthStatusApiResponse>> {
  const { requestId } = getRequestContext(request);
  const now = Date.now();
  const rawHost = request.headers.get("host") || "";
  const cookieDomain = getSharedCookieDomain(rawHost);
  const clearOtpCookie = (res: NextResponse) => {
    res.cookies.set({
      name: ADMIN_OTP_COOKIE_NAME,
      value: "",
      httpOnly: true,
      sameSite: "lax",
      domain: cookieDomain,
      maxAge: 0,
      path: "/",
    });
  };

  try {
    const challengeId = request.cookies.get(ADMIN_OTP_COOKIE_NAME)?.value;
    if (!challengeId) {
      return NextResponse.json(
        { success: false, status: "UNAUTHORIZED", serverTime: now, error: "No active challenge cookie." },
        { status: 401, headers: { "x-request-id": requestId, ...PRIVATE_NO_STORE_HEADERS } }
      );
    }

    const challengeResult = await otpService.getChallengeResult(challengeId);
    if (!challengeResult.success) {
      return NextResponse.json<AuthStatusApiResponse>(
        {
          success: false,
          status: "ERROR",
          serverTime: now,
          error: challengeResult.error || "Unable to verify challenge status right now.",
        },
        { status: 500, headers: PRIVATE_NO_STORE_HEADERS }
      );
    }

    const challenge = challengeResult.data;
    if (!challenge) {
      const response = NextResponse.json<AuthStatusApiResponse>(
        {
          success: false,
          status: "EXPIRED",
          serverTime: now,
          error: "Challenge not found.",
        },
        { headers: PRIVATE_NO_STORE_HEADERS }
      );
      clearOtpCookie(response);
      return response;
    }

    if (now > challenge.expiresAt || challenge.otpStatus === "EXPIRED") {
      const response = NextResponse.json<AuthStatusApiResponse>(
        {
          success: false,
          status: "EXPIRED",
          serverTime: now,
          error: "Verification challenge expired.",
        },
        { headers: PRIVATE_NO_STORE_HEADERS }
      );
      clearOtpCookie(response);
      return response;
    }

    if (challenge.otpStatus === "INVALIDATED") {
      const response = NextResponse.json<AuthStatusApiResponse>(
        {
          success: false,
          status: "INVALIDATED",
          serverTime: now,
          error: "Challenge invalidated.",
        },
        { headers: PRIVATE_NO_STORE_HEADERS }
      );
      clearOtpCookie(response);
      return response;
    }

    // STRICT GATE: Only elevate if primary OTP is verified AND IP is authorized
    const isPrimaryDone = Boolean(challenge.primaryOtpVerified || challenge.otpStatus === "VERIFIED");
    if (isPrimaryDone && challenge.ipVerified) {
      const session = createAdminSessionPayload(
        challenge.email,
        challenge.avatar,
        challenge.name
      );
      const signedToken = await signAdminSession(session);

      const response = NextResponse.json<AuthStatusApiResponse>(
        {
          success: true,
          status: "VERIFIED",
          serverTime: now,
          redirect: "/admin",
        },
        { headers: PRIVATE_NO_STORE_HEADERS }
      );

      const isSecure = process.env.NODE_ENV === "production";

      response.cookies.set({
        name: ADMIN_COOKIE_NAME,
        value: signedToken,
        httpOnly: true,
        secure: isSecure,
        sameSite: "lax",
        domain: cookieDomain,
        maxAge: ADMIN_SESSION_MAX_AGE_SECONDS,
        path: "/",
      });

      clearOtpCookie(response);
      return response;
    }

    const lastResent = challenge.lastResentAt || challenge.createdAt;
    const resendAvailableAt = lastResent + OTP_RESEND_COOLDOWN_MS;
    const fallbackResendAvailableAt = challenge.fallbackLastResentAt
      ? challenge.fallbackLastResentAt + OTP_RESEND_COOLDOWN_MS
      : 0;

    return NextResponse.json<AuthStatusApiResponse>(
      {
        success: true,
        status: "PENDING",
        primaryOtpVerified: isPrimaryDone,
        ipVerified: Boolean(challenge.ipVerified),
        createdAt: challenge.createdAt,
        expiresAt: challenge.expiresAt,
        resendAvailableAt,
        resendCount: challenge.resendCount || 0,
        maxResends: OTP_MAX_RESENDS,
        fallbackResendAvailableAt,
        fallbackResendCount: challenge.fallbackResendCount || 0,
        maxFallbackResends: OTP_MAX_RESENDS,
        remainingAttempts: Math.max(0, OTP_MAX_ATTEMPTS - (challenge.attemptsCount || 0)),
        serverTime: now,
      },
      { headers: PRIVATE_NO_STORE_HEADERS }
    );
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json<AuthStatusApiResponse>(
      {
        success: false,
        status: "ERROR",
        serverTime: now,
        error: error.message || "Failed to check status.",
      },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }
}
