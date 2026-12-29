import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin/session";
import { ADMIN_COOKIE_NAME, ADMIN_OTP_COOKIE_NAME } from "@/lib/admin/constants";
import { getRequestContext } from "@/lib/api/context";

export const dynamic = "force-dynamic";

const PRIVATE_NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
} as const;

export async function GET(request: NextRequest) {
  const { requestId } = getRequestContext(request);
  const session = await getAdminSession(request);
  if (!session) {
    return NextResponse.json(
      { authenticated: false, expiresAt: null, user: null },
      { status: 401, headers: { "x-request-id": requestId, ...PRIVATE_NO_STORE_HEADERS } }
    );
  }

  return NextResponse.json(
    {
      authenticated: true,
      expiresAt: session.expiresAt || null,
      user: {
        id: session.id,
        email: session.email,
        name: session.name,
        role: session.role,
        avatar: session.avatar,
      },
    },
    { status: 200, headers: { "x-request-id": requestId, ...PRIVATE_NO_STORE_HEADERS } }
  );
}

export async function DELETE(request: NextRequest) {
  const { requestId } = getRequestContext(request);
  const response = NextResponse.json(
    { success: true, message: "Logged out successfully." },
    { status: 200, headers: { "x-request-id": requestId } }
  );

  // Guarantee complete cookie detachment across all path scopes
  response.cookies.delete(ADMIN_COOKIE_NAME);
  response.cookies.delete(ADMIN_OTP_COOKIE_NAME);
  response.cookies.set({
    name: ADMIN_COOKIE_NAME,
    value: "",
    maxAge: 0,
    path: "/",
  });
  response.cookies.set({
    name: ADMIN_OTP_COOKIE_NAME,
    value: "",
    maxAge: 0,
    path: "/",
  });

  return response;
}
