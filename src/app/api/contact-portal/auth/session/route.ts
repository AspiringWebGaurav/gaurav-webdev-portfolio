/**
 * /api/contact-portal/auth/session
 * GET: Validates recruiter session cookie against Firestore and returns active status.
 * DELETE: Revokes recruiter session in Firestore and clears session cookie.
 */

import { NextResponse } from "next/server";
import {
  getRecruiterSessionFromCookies,
  createClearRecruiterSessionCookieHeader,
} from "@/lib/recruiter/services/recruiter-auth.service";

const PRIVATE_NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
} as const;

export async function GET() {
  try {
    const session = await getRecruiterSessionFromCookies();

    if (!session.isValid || !session.payload) {
      return NextResponse.json(
        {
          ok: true,
          data: {
            authenticated: false,
            recruiter: null,
            reason: session.error || null,
          },
        },
        { headers: PRIVATE_NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        data: {
          authenticated: true,
          recruiter: {
            id: session.payload.recruiterId,
            email: session.payload.email,
            name: session.payload.name,
            company: session.payload.company,
          },
        },
      },
      { headers: PRIVATE_NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error("[GET /api/contact-portal/auth/session] Error:", err);
    return NextResponse.json(
      {
        ok: true,
        data: {
          authenticated: false,
          recruiter: null,
        },
      },
      { headers: PRIVATE_NO_STORE_HEADERS }
    );
  }
}

export async function DELETE() {
  try {
    const session = await getRecruiterSessionFromCookies();

    if (session.payload?.sessionId) {
      // Lazy-load Firestore repository only when explicitly revoking an active session
      const { recruiterRepository } = await import("@/lib/dal/repositories/recruiter.repository");
      await recruiterRepository.revokeSession(session.payload.sessionId);
    }

    const response = NextResponse.json({
      ok: true,
      data: { signedOut: true },
    });

    // Clear recruiter_session cookie
    response.headers.set("Set-Cookie", createClearRecruiterSessionCookieHeader());
    return response;
  } catch (err) {
    console.error("[DELETE /api/contact-portal/auth/session] Error:", err);
    const response = NextResponse.json({ ok: true, data: { signedOut: true } });
    response.headers.set("Set-Cookie", createClearRecruiterSessionCookieHeader());
    return response;
  }
}
