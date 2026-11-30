import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { resolvePortfolioSubdomainKey } from "@/lib/ai/portfolio-ai-data";
import { getPortfolioData } from "@/lib/public-data/getPortfolioData";
import { CRAWL_CACHE_HEADERS, buildSitemapItems, serializeSitemapXml } from "@/lib/seo/crawl-docs";

export const dynamic = "force-dynamic";

export async function GET() {
  const headerList = await headers();
  const rawHost = headerList.get("x-forwarded-host") || headerList.get("host") || "";
  const key = resolvePortfolioSubdomainKey(rawHost);

  // Only root sitemap needs cached portfolio timestamps; subdomain sitemaps have zero DB work.
  const portfolioData = key === "root" ? await getPortfolioData().catch(() => null) : null;
  const xml = serializeSitemapXml(buildSitemapItems(rawHost, portfolioData));

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      ...CRAWL_CACHE_HEADERS,
    },
  });
}
