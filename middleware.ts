import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { ADMIN_COOKIE_NAME } from "@/lib/admin/constants";
import { verifyAdminSession } from "@/lib/admin/auth";
import { TALK_COOKIE_NAME, TALK_PORTAL_HOST } from "@/lib/talk/constants";
import { verifyTalkSession } from "@/lib/talk/session";
import { THEME_COOKIE_NAME, THEME_COOKIE_MAX_AGE, getSharedCookieDomain } from "@/lib/theme/cookie";

// Canonical Subdomain Host Definitions
const APPS_HUB_HOST = "apps.gauravpatil.site";
const SERVICES_HUB_HOST = "services.gauravpatil.site";

const CP_APP_HOST = "cp.apps.gauravpatil.site";
const BLE_APP_HOST = "ble.apps.gauravpatil.site";
const DOWNEX_APP_HOST = "downex.apps.gauravpatil.site";
const SM_APP_HOST = "sm.apps.gauravpatil.site";
const GPN_APP_HOST = "gpn.apps.gauravpatil.site";
const S2M_APP_HOST = "s2m.apps.gauravpatil.site";

const RESUME_SERVICE_HOST = "resume.services.gauravpatil.site";
const TALK_SERVICE_HOST = TALK_PORTAL_HOST; // "talk.services.gauravpatil.site"
const CONTACT_SERVICE_HOST = "contact.services.gauravpatil.site";

// Legacy Subdomain Hosts (301 permanent redirects)
const LEGACY_HOST_REDIRECTS: Record<string, string> = {
  "self.gauravpatil.site": APPS_HUB_HOST,
  "resume.gauravpatil.site": RESUME_SERVICE_HOST,
  "talk.gauravpatil.site": TALK_SERVICE_HOST,
  "contact.gauravpatil.site": CONTACT_SERVICE_HOST,
};

type PortalId =
  | "apps"
  | "services"
  | "cp"
  | "ble"
  | "downex"
  | "sm"
  | "gpn"
  | "send2me"
  | "resume"
  | "talk"
  | "contact";

// O(1) exact host map for production portals
const PROD_PORTAL_MAP: Record<string, PortalId> = {
  [APPS_HUB_HOST]: "apps",
  [SERVICES_HUB_HOST]: "services",
  [CP_APP_HOST]: "cp",
  [BLE_APP_HOST]: "ble",
  [DOWNEX_APP_HOST]: "downex",
  "downex.gauravpatil.site": "downex",
  [SM_APP_HOST]: "sm",
  [GPN_APP_HOST]: "gpn",
  "send2me.apps.gauravpatil.site": "send2me",
  [S2M_APP_HOST]: "send2me",
  [RESUME_SERVICE_HOST]: "resume",
  [TALK_SERVICE_HOST]: "talk",
  [CONTACT_SERVICE_HOST]: "contact",
};

const DEV_SUBDOMAIN_MAP: Record<string, PortalId> = {
  apps: "apps",
  services: "services",
  cp: "cp",
  ble: "ble",
  downex: "downex",
  sm: "sm",
  gpn: "gpn",
  send2me: "send2me",
  s2m: "send2me",
  resume: "resume",
  talk: "talk",
  contact: "contact",
};

const AI_PASSTHROUGH_PATHS = new Set([
  "/llms.txt",
  "/llms-full.txt",
  "/.well-known/llms.txt",
  "/robots.txt",
  "/sitemap.xml",
]);

const CP_LEGAL_SLUGS = new Set(["/terms", "/privacy", "/how-to-use", "/aou", "/acceptable-use", "/uninstalled"]);
const BLE_LEGAL_SLUGS = new Set(["/terms", "/privacy", "/how-to-use", "/aou", "/uninstalled"]);
const SM_GPN_LEGAL_SLUGS = new Set(["/docs", "/uninstalled", "/how-to-use", "/terms", "/privacy", "/aou"]);
const SEND2ME_LEGAL_SLUGS = new Set(["/docs", "/how-to-use", "/terms", "/privacy", "/aou", "/aup", "/uninstalled"]);
const DOWNEX_ALLOWED_EXACT = new Set([
  "/terms",
  "/privacy",
  "/policies",
  "/uninstalled",
  "/how-queues-work",
  "/queues",
  "/idm-alternative",
  "/simple-download-manager",
  "/open-source-download-manager",
  "/browser-extension",
  "/faq",
]);

const DOWNEX_REWRITE_SLUGS: Array<[string, string]> = [
  ["/how-queues-work", "/downex/how-queues-work"],
  ["/queues", "/downex/how-queues-work"],
  ["/idm-alternative", "/downex/idm-alternative"],
  ["/simple-download-manager", "/downex/simple-download-manager"],
  ["/open-source-download-manager", "/downex/open-source-download-manager"],
  ["/browser-extension", "/downex/browser-extension"],
  ["/faq", "/downex/faq"],
];

function isLocalIpOrHostname(host: string): boolean {
  return (
    host.includes("localhost") ||
    host.startsWith("127.0.0.1") ||
    host.startsWith("192.168.") ||
    host.startsWith("10.") ||
    host.startsWith("172.")
  );
}

function nextWithHeaders(request: NextRequest, entries: Array<[string, string]>): NextResponse {
  const headers = new Headers(request.headers);
  for (let i = 0; i < entries.length; i++) {
    headers.set(entries[i][0], entries[i][1]);
  }
  return NextResponse.next({ request: { headers } });
}

function rewriteWithHeaders(
  request: NextRequest,
  target: string,
  entries: Array<[string, string]>
): NextResponse {
  const headers = new Headers(request.headers);
  for (let i = 0; i < entries.length; i++) {
    headers.set(entries[i][0], entries[i][1]);
  }
  return NextResponse.rewrite(new URL(target, request.url), { request: { headers } });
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

  if (host.endsWith("downex.apps.gauravpatil.site") || host.endsWith("downex.gauravpatil.site")) {
    return "downex";
  }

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
    if (host.includes("downex.localhost")) {
      return "downex";
    }
  }

  return null;
}

function isStaticOrAssetPath(pathname: string, extraPrefix?: string, includePdf = false): boolean {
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
  if (extraPrefix && pathname.startsWith(extraPrefix)) return true;
  if (includePdf && (pathname.includes("resume-og.png") || pathname.includes(".pdf"))) return true;
  return false;
}

function matchesAnyPrefix(pathname: string, prefixes: Set<string>): boolean {
  if (prefixes.has(pathname)) return true;
  for (const prefix of prefixes) {
    if (pathname.startsWith(`${prefix}/`)) return true;
  }
  return false;
}

function isPrivateOrTalkPath(pathname: string, portal: PortalId | null): boolean {
  if (portal === "talk") return true;
  return (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/downex/admin") ||
    pathname.startsWith("/send2me/admin") ||
    pathname.startsWith("/s2m/admin") ||
    pathname.startsWith("/talk") ||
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

  // 1. Production Canonical Normalizer: www -> non-www and http -> https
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

  // 2. AI Crawler & Markdown Discovery Pass-Through / Negotiation
  if (AI_PASSTHROUGH_PATHS.has(pathname) || pathname.startsWith("/api/ai/")) {
    return NextResponse.next();
  }

  const devSubdomain = request.headers.get("x-dev-subdomain") || "";
  const portal = resolvePortal(host, isLocalHost || !isProd, devSubdomain);

  const rawAccept = request.headers.get("accept");
  const wantsMarkdown =
    pathname.endsWith(".md") ||
    (rawAccept !== null &&
      (rawAccept.includes("text/markdown") || rawAccept.toLowerCase().includes("text/markdown")));

  if (wantsMarkdown && !isPrivateOrTalkPath(pathname, portal)) {
    const mdUrl = new URL("/api/ai/markdown", request.url);
    mdUrl.searchParams.set("path", pathname);
    mdUrl.searchParams.set("host", rawHost);
    return rewriteWithHeaders(request, mdUrl.toString(), [
      ["x-ai-path", pathname],
      ["x-ai-host", rawHost],
    ]);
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

  // 3. Dedicated Portal Subdomain Rewrites (only entered when host matches a portal)
  if (portal !== null) {
    if (portal === "apps") {
      if (pathname === "/apps" || pathname === "/apps/") {
        return NextResponse.redirect(new URL(`/${search}`, request.url), 301);
      }
      const targetPath = pathname === "/" ? "/apps" : pathname.startsWith("/apps") ? pathname : `/apps${pathname}`;
      return rewriteWithHeaders(request, `${targetPath}${search}`, [["x-is-apps-hub", "true"]]);
    }

    if (portal === "services") {
      if (pathname === "/services" || pathname === "/services/") {
        return NextResponse.redirect(new URL(`/${search}`, request.url), 301);
      }
      const targetPath =
        pathname === "/" ? "/services" : pathname.startsWith("/services") ? pathname : `/services${pathname}`;
      return rewriteWithHeaders(request, `${targetPath}${search}`, [["x-is-services-hub", "true"]]);
    }

    if (portal === "cp") {
      if (pathname.startsWith("/api") || pathname.startsWith("/_next")) return NextResponse.next();
      if (pathname === "/cp" || pathname === "/cp/") {
        return NextResponse.redirect(new URL(`/${search}`, request.url), 301);
      }
      const allowed = matchesAnyPrefix(pathname, CP_LEGAL_SLUGS) || isStaticOrAssetPath(pathname, "/brand");
      if (pathname !== "/" && !allowed) {
        return notFoundSubdomainResponse(request);
      }
      const targetPath = pathname === "/" ? "/cp" : pathname.startsWith("/cp") ? pathname : `/cp${pathname}`;
      return rewriteWithHeaders(request, `${targetPath}${search}`, [["x-is-cp-portal", "true"]]);
    }

    if (portal === "ble") {
      if (pathname.startsWith("/api") || pathname.startsWith("/_next")) return NextResponse.next();
      if (pathname === "/ble" || pathname === "/ble/") {
        return NextResponse.redirect(new URL(`/${search}`, request.url), 301);
      }
      const allowed = matchesAnyPrefix(pathname, BLE_LEGAL_SLUGS) || isStaticOrAssetPath(pathname, "/brand");
      if (pathname !== "/" && !allowed) {
        return notFoundSubdomainResponse(request);
      }
      const targetPath = pathname === "/" ? "/ble" : pathname.startsWith("/ble") ? pathname : `/ble${pathname}`;
      return rewriteWithHeaders(request, `${targetPath}${search}`, [["x-is-ble-portal", "true"]]);
    }

    if (portal === "downex") {
      if (pathname.startsWith("/api") || pathname.startsWith("/_next")) return NextResponse.next();
      if (pathname === "/download" || pathname === "/download/" || pathname === "/downex" || pathname === "/downex/") {
        return NextResponse.redirect(new URL(`/${search}`, request.url), 301);
      }
      const isStatic =
        isStaticOrAssetPath(pathname, "/brand") || pathname.startsWith("/docs");
      const isDownexAdmin =
        pathname === "/admin" ||
        pathname.startsWith("/admin/") ||
        pathname === "/downex/admin" ||
        pathname.startsWith("/downex/admin/");
      const isDownexDoc =
        matchesAnyPrefix(pathname, DOWNEX_ALLOWED_EXACT) ||
        pathname.startsWith("/downex/terms") ||
        pathname.startsWith("/downex/privacy") ||
        pathname.startsWith("/downex/policies") ||
        pathname.startsWith("/downex/uninstalled") ||
        pathname.startsWith("/downex/how-queues-work") ||
        pathname.startsWith("/downex/idm-alternative") ||
        pathname.startsWith("/downex/simple-download-manager") ||
        pathname.startsWith("/downex/open-source-download-manager") ||
        pathname.startsWith("/downex/browser-extension") ||
        pathname.startsWith("/downex/faq");

      if (pathname !== "/" && !isDownexDoc && !isDownexAdmin && !isStatic) {
        return notFoundSubdomainResponse(request);
      }

      let targetPath: string;
      if (pathname === "/") {
        targetPath = "/download";
      } else if (isDownexAdmin) {
        targetPath = pathname.startsWith("/downex/admin")
          ? pathname
          : pathname.replace(/^\/admin/, "/downex/admin");
      } else if (
        pathname.startsWith("/downex/terms") ||
        pathname.startsWith("/downex/privacy") ||
        pathname.startsWith("/downex/policies") ||
        pathname.startsWith("/downex/uninstalled") ||
        pathname.startsWith("/downex/how-queues-work") ||
        pathname.startsWith("/downex/idm-alternative") ||
        pathname.startsWith("/downex/simple-download-manager") ||
        pathname.startsWith("/downex/open-source-download-manager") ||
        pathname.startsWith("/downex/browser-extension") ||
        pathname.startsWith("/downex/faq")
      ) {
        targetPath = pathname;
      } else if (pathname === "/terms" || pathname.startsWith("/terms/")) {
        targetPath = pathname.replace(/^\/terms/, "/downex/terms");
      } else if (
        pathname === "/privacy" ||
        pathname.startsWith("/privacy/") ||
        pathname === "/policies" ||
        pathname.startsWith("/policies/")
      ) {
        targetPath = pathname.replace(/^\/(privacy|policies)/, "/downex/privacy");
      } else if (pathname === "/uninstalled") {
        targetPath = "/downex/uninstalled";
      } else if (pathname.startsWith("/uninstalled/")) {
        targetPath = pathname.replace(/^\/uninstalled/, "/downex/uninstalled");
      } else {
        const matchedSlug = DOWNEX_REWRITE_SLUGS.find(
          ([src]) => pathname === src || pathname.startsWith(`${src}/`)
        );
        if (matchedSlug) {
          targetPath = matchedSlug[1];
        } else if (isStatic || pathname.startsWith("/download")) {
          targetPath = pathname;
        } else if (pathname.startsWith("/downex")) {
          targetPath = pathname.replace(/^\/downex/, "/download");
        } else {
          targetPath = `/download${pathname}`;
        }
      }

      return rewriteWithHeaders(request, `${targetPath}${search}`, [["x-is-download-portal", "true"]]);
    }

    if (portal === "sm" || portal === "gpn") {
      if (pathname.startsWith("/api") || pathname.startsWith("/_next")) return NextResponse.next();
      const base = `/${portal}`;
      if (pathname === base || pathname === `${base}/`) {
        return NextResponse.redirect(new URL(`/${search}`, request.url), 301);
      }
      const allowed =
        matchesAnyPrefix(pathname, SM_GPN_LEGAL_SLUGS) ||
        pathname.startsWith(`${base}/docs`) ||
        pathname.startsWith(`${base}/how-to-use`) ||
        pathname.startsWith(`${base}/terms`) ||
        pathname.startsWith(`${base}/privacy`) ||
        pathname.startsWith(`${base}/aou`) ||
        (portal === "sm" && pathname.startsWith("/sm/uninstalled")) ||
        isStaticOrAssetPath(pathname);

      if (pathname !== "/" && !allowed) {
        return notFoundSubdomainResponse(request);
      }

      const targetPath = pathname === "/" ? base : pathname.startsWith(base) ? pathname : `${base}${pathname}`;
      return rewriteWithHeaders(request, `${targetPath}${search}`, [[`x-is-${portal}-portal`, "true"]]);
    }

    if (portal === "send2me") {
      if (pathname.startsWith("/api") || pathname.startsWith("/_next")) return NextResponse.next();
      if (pathname === "/send2me" || pathname === "/send2me/" || pathname === "/s2m" || pathname === "/s2m/") {
        return NextResponse.redirect(new URL(`/${search}`, request.url), 301);
      }
      const isAdmin =
        pathname === "/admin" ||
        pathname.startsWith("/admin/") ||
        pathname === "/send2me/admin" ||
        pathname.startsWith("/send2me/admin/") ||
        pathname === "/s2m/admin" ||
        pathname.startsWith("/s2m/admin/");
      const isDoc =
        matchesAnyPrefix(pathname, SEND2ME_LEGAL_SLUGS) ||
        pathname.startsWith("/send2me/docs") ||
        pathname.startsWith("/send2me/how-to-use") ||
        pathname.startsWith("/send2me/terms") ||
        pathname.startsWith("/send2me/privacy") ||
        pathname.startsWith("/send2me/aou") ||
        pathname.startsWith("/send2me/uninstalled");

      if (pathname !== "/" && !isDoc && !isAdmin && !isStaticOrAssetPath(pathname)) {
        return notFoundSubdomainResponse(request);
      }

      const norm =
        pathname === "/aup" || pathname.startsWith("/aup/")
          ? pathname.replace(/^\/aup/, "/aou")
          : pathname;

      const targetPath =
        norm === "/"
          ? "/send2me"
          : isAdmin
          ? norm.startsWith("/send2me/admin")
            ? norm
            : norm.startsWith("/s2m/admin")
            ? norm.replace(/^\/s2m\/admin/, "/send2me/admin")
            : norm.replace(/^\/admin/, "/send2me/admin")
          : norm.startsWith("/send2me")
          ? norm
          : norm.startsWith("/s2m")
          ? norm.replace(/^\/s2m/, "/send2me")
          : `/send2me${norm}`;

      return rewriteWithHeaders(request, `${targetPath}${search}`, [["x-is-send2me-portal", "true"]]);
    }

    if (portal === "resume") {
      if (pathname === "/resume" || pathname === "/resume/") {
        return NextResponse.redirect(new URL(`/${search}`, request.url), 301);
      }
      if (pathname !== "/" && !pathname.startsWith("/api") && !pathname.startsWith("/_next") && !isStaticOrAssetPath(pathname, undefined, true)) {
        return notFoundSubdomainResponse(request);
      }
      const targetPath = pathname === "/" ? "/resume" : pathname.startsWith("/resume") ? pathname : `/resume${pathname}`;
      return rewriteWithHeaders(request, `${targetPath}${search}`, [["x-is-resume-portal", "true"]]);
    }

    if (portal === "talk") {
      if (pathname === "/talk" || pathname === "/talk/") {
        return NextResponse.redirect(new URL(`/${search}`, request.url), 301);
      }
      if (pathname === "/talk/login" || pathname === "/talk/login/") {
        return NextResponse.redirect(new URL(`/login${search}`, request.url), 301);
      }
      const talkToken = request.cookies.get(TALK_COOKIE_NAME)?.value;
      const isTalkAuth = talkToken ? await verifyTalkSession(talkToken) : null;
      const isLogin = pathname === "/login";

      if (!isTalkAuth && !isLogin && !pathname.startsWith("/api") && !pathname.startsWith("/_next")) {
        return NextResponse.redirect(new URL(`/login${search}`, request.url));
      }
      if (isTalkAuth && isLogin) {
        return NextResponse.redirect(new URL(`/${search}`, request.url));
      }

      const targetPath =
        pathname === "/"
          ? "/talk"
          : isLogin
          ? "/talk/login"
          : pathname.startsWith("/talk")
          ? pathname
          : `/talk${pathname}`;
      return rewriteWithHeaders(request, `${targetPath}${search}`, [["x-is-talk-portal", "true"]]);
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

  // 4. Root-Domain Prefix Redirects & Local Bare-Localhost Fallbacks
  // Fast exit for normal portfolio routes (/, /projects/*, /blog/*, /privacy, /terms, etc.)
  const firstSegEnd = pathname.indexOf("/", 1);
  const rootPrefix = firstSegEnd === -1 ? pathname : pathname.slice(0, firstSegEnd);
  const isBareLocal = isLocalHost && !host.includes(".");

  if (rootPrefix === "/apps") {
    return getSubdomainRedirect(APPS_HUB_HOST, "apps.localhost", pathname.replace(/^\/apps/, "") || "/");
  }
  if (rootPrefix === "/services") {
    return getSubdomainRedirect(SERVICES_HUB_HOST, "services.localhost", pathname.replace(/^\/services/, "") || "/");
  }
  if (rootPrefix === "/cp") {
    if (isBareLocal) return nextWithHeaders(request, [["x-is-cp-portal", "true"]]);
    return getSubdomainRedirect(CP_APP_HOST, "cp.apps.localhost", pathname.replace(/^\/cp/, "") || "/");
  }
  if (rootPrefix === "/ble") {
    if (isBareLocal) return nextWithHeaders(request, [["x-is-ble-portal", "true"]]);
    return getSubdomainRedirect(BLE_APP_HOST, "ble.apps.localhost", pathname.replace(/^\/ble/, "") || "/");
  }
  if (rootPrefix === "/download" || rootPrefix === "/downex") {
    if (isBareLocal) return nextWithHeaders(request, [["x-is-download-portal", "true"]]);
    return getSubdomainRedirect(
      DOWNEX_APP_HOST,
      "downex.apps.localhost",
      pathname.replace(/^\/(download|downex)/, "") || "/"
    );
  }
  if (rootPrefix === "/sm") {
    if (isBareLocal) return nextWithHeaders(request, [["x-is-sm-portal", "true"]]);
    return getSubdomainRedirect(SM_APP_HOST, "sm.apps.localhost", pathname.replace(/^\/sm/, "") || "/");
  }
  if (rootPrefix === "/gpn") {
    if (isBareLocal) return nextWithHeaders(request, [["x-is-gpn-portal", "true"]]);
    return getSubdomainRedirect(GPN_APP_HOST, "gpn.apps.localhost", pathname.replace(/^\/gpn/, "") || "/");
  }
  if (rootPrefix === "/send2me" || rootPrefix === "/s2m") {
    if (isBareLocal) {
      if (rootPrefix === "/s2m") {
        return rewriteWithHeaders(request, `${pathname.replace(/^\/s2m/, "/send2me")}${search}`, [
          ["x-is-send2me-portal", "true"],
        ]);
      }
      return nextWithHeaders(request, [["x-is-send2me-portal", "true"]]);
    }
    return getSubdomainRedirect(
      S2M_APP_HOST,
      "s2m.apps.localhost",
      pathname.replace(/^\/(send2me|s2m)/, "") || "/"
    );
  }
  if (rootPrefix === "/resume") {
    if (!(pathname.includes("opengraph-image") || pathname.includes("twitter-image"))) {
      return getSubdomainRedirect(
        RESUME_SERVICE_HOST,
        "resume.services.localhost",
        pathname.replace(/^\/resume/, "") || "/"
      );
    }
  }
  if (rootPrefix === "/talk") {
    if (pathname === "/talk/login" || pathname === "/talk/login/") {
      return getSubdomainRedirect(TALK_SERVICE_HOST, "talk.services.localhost", "/login");
    }
    return getSubdomainRedirect(TALK_SERVICE_HOST, "talk.services.localhost", pathname.replace(/^\/talk/, "") || "/");
  }
  if (rootPrefix === "/contact-portal") {
    return getSubdomainRedirect(
      CONTACT_SERVICE_HOST,
      "contact.services.localhost",
      pathname.replace(/^\/contact-portal/, "") || "/"
    );
  }

  // 5. Dynamic Admin Gatekeeper Routing (/admin/*)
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

  // Only emit Set-Cookie on explicit ?theme= query handoff so Edge CDN caches public HTML cleanly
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
    "/((?!api|_next/static|_next/image|_vercel|opengraph-image|twitter-image|favicon\\.ico|icon\\.png|icon\\.svg|apple-icon\\.png|apple-touch-icon\\.png|og-image\\.png|manifest\\.webmanifest|robots\\.txt|sitemap\\.xml|.*\\.(?:jpg|jpeg|gif|png|webp|avif|svg|ico|pdf|mp4|webm|json|woff|woff2|ttf|otf|eot|glb|gltf|mp3|wav|ogg|xml|txt|map|css|js)$).*)",
  ],
};
