import { PROJECT_CASE_STUDIES } from "@/lib/data/case-studies";
import { DOWNEX_ORIGIN, DOWNEX_SITEMAP_URLS } from "@/lib/data/downex-seo";
import { SUBDOMAIN_ORIGINS, resolvePortfolioSubdomainKey, type SubdomainKey } from "@/lib/ai/portfolio-ai-data";
import type { PublicPortfolioProjection } from "@/types/portfolio";

export const CRAWL_CACHE_HEADERS = {
  "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
  Vary: "Host, X-Forwarded-Host",
} as const;

const AI_AND_SEARCH_AGENTS = [
  "OAI-SearchBot",
  "ChatGPT-User",
  "GPTBot",
  "PerplexityBot",
  "Perplexity-User",
  "ClaudeBot",
  "Claude-User",
  "Claude-SearchBot",
  "Googlebot",
  "Google-Extended",
  "Applebot-Extended",
  "Amazonbot",
  "*",
] as const;

const APP_DOC_ALLOW_PATHS = [
  "/",
  "/docs",
  "/how-to-use",
  "/terms",
  "/privacy",
  "/aou",
  "/llms.txt",
  "/llms-full.txt",
  "/.well-known/llms.txt",
];

const APP_DISALLOW_PATHS = ["/admin", "/api", "/uninstalled"];

function formatRobotsBlocks(allow: string[], disallow: string[]): string {
  const allowLines = allow.map((path) => `Allow: ${path}`);
  const disallowLines = disallow.map((path) => `Disallow: ${path}`);
  return AI_AND_SEARCH_AGENTS.map((ua) =>
    [`User-Agent: ${ua}`, ...allowLines, ...disallowLines].join("\n")
  ).join("\n\n");
}

/** Builds per-subdomain robots.txt content matching all AI/search crawler policies. */
export function buildRobotsTxt(rawHost: string): string {
  const key: SubdomainKey = resolvePortfolioSubdomainKey(rawHost);

  if (key === "talk") {
    return `User-Agent: *\nDisallow: /\n\nHost: ${SUBDOMAIN_ORIGINS.talk}\n`;
  }

  let allow: string[];
  let disallow: string[];

  if (key === "downex") {
    allow = [
      "/",
      "/idm-alternative",
      "/simple-download-manager",
      "/open-source-download-manager",
      "/browser-extension",
      "/how-queues-work",
      "/faq",
      "/terms",
      "/privacy",
      "/llms.txt",
      "/llms-full.txt",
      "/.well-known/llms.txt",
    ];
    disallow = APP_DISALLOW_PATHS;
  } else if (key === "cp") {
    allow = ["/", "/how-to-use", "/terms", "/privacy", "/aou", "/llms.txt", "/llms-full.txt", "/.well-known/llms.txt"];
    disallow = APP_DISALLOW_PATHS;
  } else if (key === "sm" || key === "gpn" || key === "send2me") {
    allow = APP_DOC_ALLOW_PATHS;
    disallow = APP_DISALLOW_PATHS;
  } else if (key !== "root") {
    allow = ["/", "/llms.txt", "/llms-full.txt", "/.well-known/llms.txt"];
    disallow = ["/admin", "/api", "/wa", "/chat/room"];
  } else {
    allow = [
      "/",
      "/projects",
      "/blog",
      "/privacy",
      "/terms",
      "/security",
      "/accessibility",
      "/chat",
      "/llms.txt",
      "/llms-full.txt",
      "/.well-known/llms.txt",
    ];
    disallow = ["/admin", "/api", "/wa", "/chat/room", "/talk"];
  }

  const origin = SUBDOMAIN_ORIGINS[key];
  return `${formatRobotsBlocks(allow, disallow)}\n\nHost: ${origin}\nSitemap: ${origin}/sitemap.xml\n`;
}

export interface SitemapItem {
  url: string;
  lastModified: Date;
  changeFrequency: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority: number;
}

const RELEASE_DATE = new Date("2026-11-27T00:00:00.000Z");

const APP_SUBDOMAIN_SITEMAP_SPECS: Record<
  "cp" | "sm" | "gpn" | "send2me",
  Array<{ path: string; changeFrequency: "weekly" | "monthly"; priority: number }>
> = {
  cp: [
    { path: "", changeFrequency: "weekly", priority: 1.0 },
    { path: "/how-to-use", changeFrequency: "weekly", priority: 0.9 },
    { path: "/terms", changeFrequency: "monthly", priority: 0.6 },
    { path: "/privacy", changeFrequency: "monthly", priority: 0.6 },
    { path: "/aou", changeFrequency: "monthly", priority: 0.6 },
  ],
  sm: [
    { path: "", changeFrequency: "weekly", priority: 1.0 },
    { path: "/how-to-use", changeFrequency: "weekly", priority: 0.9 },
    { path: "/docs", changeFrequency: "weekly", priority: 0.85 },
    { path: "/terms", changeFrequency: "monthly", priority: 0.6 },
    { path: "/privacy", changeFrequency: "monthly", priority: 0.6 },
    { path: "/aou", changeFrequency: "monthly", priority: 0.6 },
  ],
  gpn: [
    { path: "", changeFrequency: "weekly", priority: 1.0 },
    { path: "/how-to-use", changeFrequency: "weekly", priority: 0.9 },
    { path: "/docs", changeFrequency: "weekly", priority: 0.85 },
    { path: "/terms", changeFrequency: "monthly", priority: 0.6 },
    { path: "/privacy", changeFrequency: "monthly", priority: 0.6 },
    { path: "/aou", changeFrequency: "monthly", priority: 0.6 },
  ],
  send2me: [
    { path: "", changeFrequency: "weekly", priority: 1.0 },
    { path: "/how-to-use", changeFrequency: "weekly", priority: 0.9 },
    { path: "/docs", changeFrequency: "weekly", priority: 0.85 },
    { path: "/terms", changeFrequency: "monthly", priority: 0.6 },
    { path: "/privacy", changeFrequency: "monthly", priority: 0.6 },
    { path: "/aou", changeFrequency: "monthly", priority: 0.6 },
  ],
};

function parseValidDate(raw: string | undefined, fallback: Date): Date {
  if (!raw) return fallback;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Builds structured sitemap items for the resolved subdomain using cached portfolio data when root. */
export function buildSitemapItems(
  rawHost: string,
  portfolioData?: PublicPortfolioProjection | null
): SitemapItem[] {
  const key: SubdomainKey = resolvePortfolioSubdomainKey(rawHost);

  if (key === "talk") {
    return [];
  }

  if (key === "downex") {
    return DOWNEX_SITEMAP_URLS.map((entry) => ({
      url: `${DOWNEX_ORIGIN}${entry.path}`,
      lastModified: RELEASE_DATE,
      changeFrequency: entry.changeFrequency,
      priority: entry.priority,
    }));
  }

  if (key === "cp" || key === "sm" || key === "gpn" || key === "send2me") {
    const origin = SUBDOMAIN_ORIGINS[key];
    return APP_SUBDOMAIN_SITEMAP_SPECS[key].map((entry) => ({
      url: `${origin}${entry.path}`,
      lastModified: RELEASE_DATE,
      changeFrequency: entry.changeFrequency,
      priority: entry.priority,
    }));
  }

  if (key !== "root") {
    return [
      {
        url: SUBDOMAIN_ORIGINS[key],
        lastModified: RELEASE_DATE,
        changeFrequency: "weekly",
        priority: 1.0,
      },
    ];
  }

  const baseUrl = SUBDOMAIN_ORIGINS.root;
  const homeLastModified = parseValidDate(portfolioData?.seo?.updatedAt, RELEASE_DATE);
  const projects = portfolioData?.projects || [];

  const items: SitemapItem[] = [
    { url: baseUrl, lastModified: homeLastModified, changeFrequency: "weekly", priority: 1.0 },
    { url: `${baseUrl}/projects`, lastModified: homeLastModified, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/blog`, lastModified: homeLastModified, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/chat`, lastModified: RELEASE_DATE, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/privacy`, lastModified: RELEASE_DATE, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/terms`, lastModified: RELEASE_DATE, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/security`, lastModified: RELEASE_DATE, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/accessibility`, lastModified: RELEASE_DATE, changeFrequency: "monthly", priority: 0.7 },
  ];

  const caseStudyEntries = Object.entries(PROJECT_CASE_STUDIES);
  for (const [slug, study] of caseStudyEntries) {
    const projectDoc = projects.find((p) => p.slug === slug || p.id === study.projectId);
    const projectLastModified = parseValidDate(
      projectDoc?.updatedAt || study.publishedDate,
      RELEASE_DATE
    );
    items.push({
      url: `${baseUrl}/projects/${slug}`,
      lastModified: projectLastModified,
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  for (const [slug, study] of caseStudyEntries) {
    items.push({
      url: `${baseUrl}/blog/${slug}`,
      lastModified: parseValidDate(study.publishedDate, RELEASE_DATE),
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  return items;
}

/** Renders sitemap items into valid XML 1.0 urlset markup. */
export function serializeSitemapXml(items: SitemapItem[]): string {
  if (items.length === 0) {
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>\n`;
  }

  const urls = items
    .map(
      (item) =>
        `<url>\n<loc>${escapeXml(item.url)}</loc>\n<lastmod>${item.lastModified.toISOString()}</lastmod>\n<changefreq>${item.changeFrequency}</changefreq>\n<priority>${item.priority}</priority>\n</url>`
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
