import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { ADMIN_COOKIE_NAME } from "@/lib/admin/constants";
import { verifyAdminSession } from "@/lib/admin/auth";
import { THEME_COOKIE_NAME, THEME_COOKIE_MAX_AGE, getSharedCookieDomain } from "@/lib/theme/cookie";

// Canonical Service Subdomain Host Definitions
const RESUME_SERVICE_HOST = "resume.services.gauravpatil.site";
const CONTACT_SERVICE_HOST = "contact.services.gauravpatil.site";

// Legacy Subdomain Hosts (301 permanent redirects)
const LEGACY_HOST_REDIRECTS: Record<string, string> = {
  "resume.gauravpatil.site": RESUME_SERVICE_HOST,
  "contact.gauravpatil.site": CONTACT_SERVICE_HOST,
};

type PortalId = "resume" | "contact";

const PROD_PORTAL_MAP: Record<string, PortalId> = {
  [RESUME_SERVICE_HOST]: "resume",
  [CONTACT_SERVICE_HOST]: "contact",
};

const DEV_SUBDOMAIN_MAP: Record<string, PortalId> = {
  resume: "resume",
  contact: "contact",
};

const AI_PASSTHROUGH_PATHS = new Set([
  "/llms.txt",
  "/llms-full.txt",
  "/.well-known/llms.txt",
  "/robots.txt",
  "/sitemap.xml",
]);

function isLocalIpOrHostname(host: string): boolean {
  return (
    host.includes("localhost") ||
    host.startsWith("127.0.0.1") ||
    host.startsWith("192.168.") ||
    host.startsWith("10.") ||
    host.startsWith("172.")
  );
}

function rewriteDirect(request: NextRequest, target: string): NextResponse {
  return NextResponse.rewrite(new URL(target, request.url));
}

function rewriteWithHeaders(
  request: NextRequest,
  target: string,
  _entries: Array<[string, string]>
): NextResponse {
  return rewriteDirect(request, target);
}

function notFoundSubdomainResponse(request: NextRequest): NextResponse {
  const res = NextResponse.rewrite(new URL("/__subdomain_not_found__", request.url), { status: 404 });
  res.headers.set("x-robots-tag", "noindex, nofollow");
  res.headers.set("cache-control", "public, max-age=300, s-maxage=3600");
  return res;
}

function resolvePortal(host: string, allowDevSubdomains: boolean, devSubdomain: string): PortalId | null {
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
    pathname === "/sitemap.xml" ||
    pathname.includes("robots.txt") ||
    pathname.includes("sitemap.xml")
  ) {
    return true;
  }
  if (includePdf && (pathname.includes("resume-og.png") || pathname.includes(".pdf"))) return true;
  return false;
}

function isPrivateOrTalkPath(pathname: string): boolean {
  return (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/wa") ||
    pathname.startsWith("/chat/room")
  );
}

async function handleRouting(
  request: NextRequest,
  host: string,
  rawHost: string,
  isLocalHost: boolean,
  isProd: boolean
): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl;

  if (isProd && host) {
    const forwardedProto = request.headers.get("x-forwarded-proto");
    const isWww = host.startsWith("www.");
    const isHttp = forwardedProto === "http" || request.nextUrl.protocol === "http:";

    if (isWww || isHttp) {
      const canonicalHost = rawHost.replace(/^www\./i, "");
      return NextResponse.redirect(new URL(`https://${canonicalHost}${pathname}${search}`), 301);
    }

    const legacyTargetHost = LEGACY_HOST_REDIRECTS[host];
    if (legacyTargetHost) {
      return NextResponse.redirect(new URL(`https://${legacyTargetHost}${pathname}${search}`), 301);
    }
  }

  if (AI_PASSTHROUGH_PATHS.has(pathname) || pathname.startsWith("/api/ai/")) {
    return NextResponse.next();
  }

  const devSubdomain = request.headers.get("x-dev-subdomain") || "";
  const portal = resolvePortal(host, isLocalHost || !isProd, devSubdomain);

  const rawAccept = request.headers.get("accept");
  const wantsMarkdown =
    pathname.endsWith(".md") ||
    (rawAccept !== null && rawAccept.toLowerCase().includes("text/markdown"));

  if (wantsMarkdown && !isPrivateOrTalkPath(pathname)) {
    const mdUrl = new URL("/api/ai/markdown", request.url);
    mdUrl.searchParams.set("path", pathname);
    mdUrl.searchParams.set("host", rawHost);
    return NextResponse.rewrite(mdUrl);
  }

  const getSubdomainRedirect = (
    prodHost: string,
    localSubdomain: string,
    cleanPath: string,
    isPermanent = true
  ): NextResponse => {
    if (isProd) {
      return NextResponse.redirect(new URL(`https://${prodHost}${cleanPath}${search}`), isPermanent ? 301 : 302);
    }
    const colonIdx = rawHost.indexOf(":");
    const localPort = colonIdx !== -1 ? rawHost.slice(colonIdx) : ":3000";
    return NextResponse.redirect(new URL(`http://${localSubdomain}${localPort}${cleanPath}${search}`), 307);
  };

  if (portal !== null) {
    if (portal === "resume") {
      if (pathname === "/resume" || pathname === "/resume/") {
        return NextResponse.redirect(new URL(`/${search}`, request.url), 301);
      }
      if (pathname !== "/" && !pathname.startsWith("/api") && !pathname.startsWith("/_next") && !isStaticOrAssetPath(pathname, true)) {
        return notFoundSubdomainResponse(request);
      }
      const targetPath = pathname === "/" ? "/resume" : pathname.startsWith("/resume") ? pathname : `/resume${pathname}`;
      return rewriteWithHeaders(request, `${targetPath}${search}`, [["x-is-resume-portal", "true"]]);
    }

    // portal === "contact"
    if (
      pathname === "/contact-portal" ||
      pathname === "/contact-portal/" ||
      pathname === "/contact" ||
      pathname === "/contact/"
    ) {
      return NextResponse.redirect(new URL(`/${search}`, request.url), 301);
    }
    const targetPath = pathname.startsWith("/contact-portal")
      ? pathname
      : pathname === "/"
      ? "/contact-portal"
      : `/contact-portal${pathname}`;
    return rewriteWithHeaders(request, `${targetPath}${search}`, [["x-is-contact-portal", "true"]]);
  }

  const firstSegEnd = pathname.indexOf("/", 1);
  const rootPrefix = firstSegEnd === -1 ? pathname : pathname.slice(0, firstSegEnd);

  if (rootPrefix === "/resume") {
    if (!(pathname.includes("opengraph-image") || pathname.includes("twitter-image"))) {
      return getSubdomainRedirect(
        RESUME_SERVICE_HOST,
        "resume.services.localhost",
        pathname.replace(/^\/resume/, "") || "/"
      );
    }
  }
  if (rootPrefix === "/contact-portal") {
    return getSubdomainRedirect(
      CONTACT_SERVICE_HOST,
      "contact.services.localhost",
      pathname.replace(/^\/contact-portal/, "") || "/"
    );
  }

  if (rootPrefix === "/admin") {
    const sessionCookie = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    const verifiedSession = sessionCookie ? await verifyAdminSession(sessionCookie) : null;
    const isAuthenticated = verifiedSession !== null;
    const isSignedWhatsAppNotify =
      pathname === "/admin/whatsapp/notify" && Boolean(request.nextUrl.searchParams.get("sig"));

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

  return NextResponse.next();
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/_vercel") || pathname.startsWith("/_next")) {
    return NextResponse.next();
  }

  const rawHost = request.headers.get("host") || "";
  const colonIdx = rawHost.indexOf(":");
  const host = (colonIdx === -1 ? rawHost : rawHost.slice(0, colonIdx)).toLowerCase();
  const isLocalHost = isLocalIpOrHostname(host);
  const isSecure = process.env.NODE_ENV !== "development" && !isLocalHost;
  const isProd = isSecure && !host.endsWith(".vercel.app");

  const response = await handleRouting(request, host, rawHost, isLocalHost, isProd);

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
  matcher: [
    "/((?!api|_next/static|_next/image|_next/data|_vercel|\\.well-known|opengraph-image|twitter-image|favicon\\.ico|icon\\.png|icon\\.svg|apple-icon\\.png|apple-touch-icon\\.png|og-image\\.png|manifest\\.webmanifest|robots\\.txt|sitemap\\.xml|.*\\.(?:jpg|jpeg|gif|png|webp|avif|svg|ico|pdf|mp4|webm|json|woff|woff2|ttf|otf|eot|glb|gltf|mp3|wav|ogg|xml|txt|map|css|js|exe|apk|msi|bin|zip|wasm|webmanifest)$).*)",
  ],
};
