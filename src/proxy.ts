import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { ADMIN_COOKIE_NAME } from "@/lib/admin/constants";
import { verifyAdminSession } from "@/lib/admin/auth";
import {
  THEME_COOKIE_NAME,
  THEME_COOKIE_MAX_AGE,
  getSharedCookieDomain,
} from "@/lib/theme/cookie";

function isLocalIpOrHostname(host: string): boolean {
  return (
    host.includes("localhost") ||
    host.startsWith("127.0.0.1") ||
    host.startsWith("192.168.") ||
    host.startsWith("10.") ||
    host.startsWith("172.")
  );
}

async function handleAdminGuard(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;
  const sessionCookie = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const verifiedSession = sessionCookie
    ? await verifyAdminSession(sessionCookie)
    : null;
  const isAuthenticated = verifiedSession !== null;
  const isSignedWhatsAppNotify =
    pathname === "/admin/whatsapp/notify" &&
    Boolean(request.nextUrl.searchParams.get("sig"));

  const isPublicAdminRoute =
    pathname === "/admin/login" ||
    pathname === "/admin/terms" ||
    pathname === "/admin/privacy" ||
    isSignedWhatsAppNotify;

  const isOtpRoute = pathname === "/admin/otp";
  const otpChallengeCookie = request.cookies.get("admin_otp_challenge")?.value;

  if (isAuthenticated && isOtpRoute) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  if (isOtpRoute) {
    return otpChallengeCookie
      ? NextResponse.next()
      : NextResponse.redirect(new URL("/admin/login", request.url));
  }

  if (isAuthenticated && pathname === "/admin/login") {
    if (request.nextUrl.searchParams.get("signedOut") === "true") {
      const response = NextResponse.next();
      response.cookies.delete(ADMIN_COOKIE_NAME);
      return response;
    }
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  if (!isAuthenticated && !isPublicAdminRoute && pathname !== "/admin") {
    const response = NextResponse.redirect(new URL("/admin/login", request.url));
    if (sessionCookie) {
      response.cookies.delete(ADMIN_COOKIE_NAME);
    }
    return response;
  }

  return NextResponse.next();
}

export async function proxy(request: NextRequest) {
  const rawHost = request.headers.get("host") || "";
  const colonIdx = rawHost.indexOf(":");
  const host = (colonIdx === -1 ? rawHost : rawHost.slice(0, colonIdx)).toLowerCase();
  const isLocalHost = isLocalIpOrHostname(host);
  const isSecure = process.env.NODE_ENV !== "development" && !isLocalHost;

  const response = await handleAdminGuard(request);

  const themeQuery = request.nextUrl.searchParams.get("theme");
  if (themeQuery === "light" || themeQuery === "dark") {
    const domain = getSharedCookieDomain(host);
    response.cookies.set(THEME_COOKIE_NAME, themeQuery, {
      path: "/",
      domain: domain || undefined,
      maxAge: THEME_COOKIE_MAX_AGE,
      sameSite: "lax",
      secure: isSecure,
      httpOnly: false,
    });
  }

  return response;
}

export const config = {
  // Cloudflare request optimization: only run proxy middleware on /admin routes.
  // Public pages (/, /projects, /404) and bot scans bypass middleware completely.
  matcher: ["/admin", "/admin/:path*"],
};
