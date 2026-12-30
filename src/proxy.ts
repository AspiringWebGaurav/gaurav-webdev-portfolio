import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { ADMIN_COOKIE_NAME } from "@/lib/admin/constants";
import { verifyAdminSession } from "@/lib/admin/auth";
import {
  THEME_COOKIE_NAME,
  THEME_COOKIE_MAX_AGE,
  getSharedCookieDomain,
} from "@/lib/theme/cookie";

// Canonical Service Subdomain Host Definitions
const RESUME_SERVICE_HOST = "resume.services.gauravpatil.site";
const CONTACT_SERVICE_HOST = "contact.services.gauravpatil.site";

type PortalId = "resume" | "contact";

const PROD_PORTAL_MAP: Record<string, PortalId> = {
  [RESUME_SERVICE_HOST]: "resume",
  [CONTACT_SERVICE_HOST]: "contact",
};

const DEV_SUBDOMAIN_MAP: Record<string, PortalId> = {
  resume: "resume",
  contact: "contact",
};

function isLocalIpOrHostname(host: string): boolean {
  return (
    host.includes("localhost") ||
    host.startsWith("127.0.0.1") ||
    host.startsWith("192.168.") ||
    host.startsWith("10.") ||
    host.startsWith("172.")
  );
}

function resolvePortal(
  host: string,
  allowDevSubdomains: boolean,
  devSubdomain: string
): PortalId | null {
  const exact = PROD_PORTAL_MAP[host];
  if (exact) return exact;

  if (!allowDevSubdomains) return null;

  if (devSubdomain && DEV_SUBDOMAIN_MAP[devSubdomain]) {
    return DEV_SUBDOMAIN_MAP[devSubdomain];
  }

  const dotIdx = host.indexOf(".");
  if (dotIdx !== -1 && (host.includes(".localhost") || host.endsWith(".localhost"))) {
    const firstLabel = host.slice(0, dotIdx);
    if (DEV_SUBDOMAIN_MAP[firstLabel]) {
      return DEV_SUBDOMAIN_MAP[firstLabel];
    }
  }

  return null;
}

function isStaticOrAssetPath(pathname: string, includePdf = false): boolean {
  if (
    pathname.includes("opengraph-image") ||
    pathname.includes("twitter-image") ||
    pathname.includes("icon") ||
    pathname.includes("favicon") ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml"
  ) {
    return true;
  }
  if (includePdf && (pathname.includes("resume-og.png") || pathname.includes(".pdf"))) {
    return true;
  }
  return false;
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
  const { pathname, search } = request.nextUrl;

  if (pathname.startsWith("/_vercel") || pathname.startsWith("/_next")) {
    return NextResponse.next();
  }

  const rawHost = request.headers.get("host") || "";
  const colonIdx = rawHost.indexOf(":");
  const host = (colonIdx === -1 ? rawHost : rawHost.slice(0, colonIdx)).toLowerCase();
  const isLocalHost = isLocalIpOrHostname(host);
  const isSecure = process.env.NODE_ENV !== "development" && !isLocalHost;
  const isProd = isSecure && !host.endsWith(".vercel.app");

  const devSubdomain = request.headers.get("x-dev-subdomain") || "";
  const portal = resolvePortal(host, isLocalHost || !isProd, devSubdomain);

  let response: NextResponse;

  if (portal === "resume") {
    if (pathname === "/resume" || pathname === "/resume/") {
      response = NextResponse.redirect(new URL(`/${search}`, request.url), 301);
    } else if (isStaticOrAssetPath(pathname, true)) {
      response = NextResponse.next();
    } else if (pathname !== "/" && !pathname.startsWith("/api")) {
      response = NextResponse.rewrite(new URL("/not-found", request.url), {
        status: 404,
      });
      response.headers.set("x-robots-tag", "noindex, nofollow");
    } else {
      const targetPath =
        pathname === "/"
          ? "/resume"
          : pathname.startsWith("/resume")
            ? pathname
            : `/resume${pathname}`;
      response = NextResponse.rewrite(new URL(`${targetPath}${search}`, request.url));
      response.headers.set("x-is-resume-portal", "true");
    }
  } else if (portal === "contact") {
    if (
      pathname === "/contact-portal" ||
      pathname === "/contact-portal/" ||
      pathname === "/contact" ||
      pathname === "/contact/"
    ) {
      response = NextResponse.redirect(new URL(`/${search}`, request.url), 301);
    } else if (isStaticOrAssetPath(pathname, false)) {
      response = NextResponse.next();
    } else {
      const targetPath = pathname.startsWith("/contact-portal")
        ? pathname
        : pathname === "/"
          ? "/contact-portal"
          : `/contact-portal${pathname}`;
      response = NextResponse.rewrite(new URL(`${targetPath}${search}`, request.url));
      response.headers.set("x-is-contact-portal", "true");
    }
  } else if (pathname.startsWith("/admin")) {
    response = await handleAdminGuard(request);
  } else if (
    isProd &&
    (pathname === "/resume" || pathname.startsWith("/resume/")) &&
    !pathname.includes("opengraph-image") &&
    !pathname.includes("twitter-image")
  ) {
    const cleanPath = pathname.replace(/^\/resume/, "") || "/";
    response = NextResponse.redirect(
      new URL(`https://${RESUME_SERVICE_HOST}${cleanPath}${search}`),
      301
    );
  } else if (
    isProd &&
    (pathname === "/contact-portal" || pathname.startsWith("/contact-portal/"))
  ) {
    const cleanPath = pathname.replace(/^\/contact-portal/, "") || "/";
    response = NextResponse.redirect(
      new URL(`https://${CONTACT_SERVICE_HOST}${cleanPath}${search}`),
      301
    );
  } else {
    response = NextResponse.next();
  }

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
  // Match page routes for subdomain portal routing (resume.services.*, contact.services.*)
  // and /admin auth guards while bypassing static assets and API routes.
  matcher: [
    "/((?!api|_next/static|_next/image|_next/data|_vercel|\\.well-known|opengraph-image|twitter-image|favicon\\.ico|icon\\.png|icon\\.svg|apple-icon\\.png|apple-touch-icon\\.png|og-image\\.png|manifest\\.webmanifest|robots\\.txt|sitemap\\.xml|.*\\.(?:jpg|jpeg|gif|png|webp|avif|svg|ico|pdf|mp4|webm|json|woff|woff2|ttf|otf|eot|glb|gltf|mp3|wav|ogg|xml|txt|map|css|js|exe|apk|msi|bin|zip|wasm|webmanifest)$).*)",
  ],
};
