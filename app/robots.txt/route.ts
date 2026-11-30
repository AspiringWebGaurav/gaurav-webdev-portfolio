import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { CRAWL_CACHE_HEADERS, buildRobotsTxt } from "@/lib/seo/crawl-docs";

export const dynamic = "force-dynamic";

export async function GET() {
  const headerList = await headers();
  const rawHost = headerList.get("x-forwarded-host") || headerList.get("host") || "";
  const body = buildRobotsTxt(rawHost);

  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      ...CRAWL_CACHE_HEADERS,
    },
  });
}
