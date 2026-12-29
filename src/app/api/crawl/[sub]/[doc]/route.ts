import { NextResponse } from "next/server";
import {
  SUBDOMAIN_ORIGINS,
  buildLlmsFullTxt,
  buildLlmsTxt,
  getAiPortfolioSnapshot,
  type SubdomainKey,
} from "@/lib/ai/portfolio-ai-data";
import { getPortfolioData } from "@/lib/public-data/getPortfolioData";
import {
  CRAWL_CACHE_HEADERS,
  buildRobotsTxt,
  buildSitemapItems,
  serializeSitemapXml,
} from "@/lib/seo/crawl-docs";

export const dynamic = "force-static";
export const revalidate = 86400;

const SUBDOMAIN_KEYS: readonly SubdomainKey[] = [
  "root",
  "apps",
  "services",
  "downex",
  "cp",
  "ble",
  "sm",
  "gpn",
  "send2me",
  "resume",
  "contact",
  "talk",
  "self",
];

const DOC_TYPES = ["robots", "sitemap", "llms", "llms-full"] as const;
type CrawlDocType = (typeof DOC_TYPES)[number];

export function generateStaticParams() {
  return SUBDOMAIN_KEYS.flatMap((sub) =>
    DOC_TYPES.map((doc) => ({ sub, doc }))
  );
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ sub: string; doc: string }> }
) {
  const { sub, doc } = await context.params;
  const subKey = (SUBDOMAIN_KEYS.includes(sub as SubdomainKey) ? sub : "root") as SubdomainKey;
  const docType = (DOC_TYPES.includes(doc as CrawlDocType) ? doc : "robots") as CrawlDocType;
  const origin = SUBDOMAIN_ORIGINS[subKey];

  if (docType === "robots") {
    return new NextResponse(buildRobotsTxt(origin), {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        ...CRAWL_CACHE_HEADERS,
      },
    });
  }

  if (docType === "sitemap") {
    const portfolioData =
      subKey === "root" ? await getPortfolioData().catch(() => null) : null;
    const xml = serializeSitemapXml(buildSitemapItems(origin, portfolioData));
    return new NextResponse(xml, {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        ...CRAWL_CACHE_HEADERS,
      },
    });
  }

  const snapshot = await getAiPortfolioSnapshot();
  const body =
    docType === "llms-full"
      ? buildLlmsFullTxt(origin, snapshot)
      : buildLlmsTxt(origin, snapshot);

  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      ...CRAWL_CACHE_HEADERS,
    },
  });
}
