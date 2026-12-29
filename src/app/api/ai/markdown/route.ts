import { NextRequest, NextResponse } from "next/server";
import {
  SUBDOMAIN_ORIGINS,
  buildPageMarkdown,
  getAiPortfolioSnapshot,
  resolvePortfolioSubdomainKey,
} from "@/lib/ai/portfolio-ai-data";

interface CachedMarkdownEntry {
  markdown: string;
  canonicalUrl: string;
  expiresAt: number;
}

const MARKDOWN_CACHE_TTL_MS = 60 * 60 * 1000;
const MAX_MARKDOWN_CACHE_ENTRIES = 128;

const markdownCacheGlobal = globalThis as unknown as {
  __gpMarkdownCache?: Map<string, CachedMarkdownEntry>;
};
const markdownCache =
  markdownCacheGlobal.__gpMarkdownCache ?? new Map<string, CachedMarkdownEntry>();
markdownCacheGlobal.__gpMarkdownCache = markdownCache;

export async function GET(req: NextRequest) {
  const rawHost =
    req.headers.get("x-ai-host") ||
    req.nextUrl.searchParams.get("host") ||
    req.headers.get("x-forwarded-host") ||
    req.headers.get("host") ||
    "gauravpatil.site";
  const rawPath =
    req.headers.get("x-ai-path") ||
    req.nextUrl.searchParams.get("path") ||
    (req.nextUrl.pathname !== "/api/ai/markdown" ? req.nextUrl.pathname : "/");

  const subKey = resolvePortfolioSubdomainKey(rawHost);
  const canonicalOrigin = SUBDOMAIN_ORIGINS[subKey];
  const normalizedPath = (rawPath || "/").split("?")[0].replace(/\.md$/i, "") || "/";
  const cacheKey = `${subKey}:${normalizedPath}`;
  const now = Date.now();

  const cached = markdownCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return new NextResponse(cached.markdown, {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
        Link: `<${cached.canonicalUrl}>; rel="canonical", </llms.txt>; rel="alternate"; type="text/plain", </llms-full.txt>; rel="alternate"; type="text/plain"`,
        "X-Robots-Tag": "noindex, follow",
      },
    });
  }

  const snapshot = await getAiPortfolioSnapshot();
  const { markdown, canonicalUrl } = buildPageMarkdown(normalizedPath, canonicalOrigin, snapshot);

  if (markdownCache.size >= MAX_MARKDOWN_CACHE_ENTRIES) {
    const oldestKey = markdownCache.keys().next().value;
    if (oldestKey) markdownCache.delete(oldestKey);
  }
  markdownCache.set(cacheKey, {
    markdown,
    canonicalUrl,
    expiresAt: now + MARKDOWN_CACHE_TTL_MS,
  });

  return new NextResponse(markdown, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      Link: `<${canonicalUrl}>; rel="canonical", </llms.txt>; rel="alternate"; type="text/plain", </llms-full.txt>; rel="alternate"; type="text/plain"`,
      "X-Robots-Tag": "noindex, follow",
    },
  });
}
