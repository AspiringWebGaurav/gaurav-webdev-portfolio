import { NextResponse } from "next/server";
import { isD1Available } from "@/lib/db/d1";
import { redisDataSource } from "@/lib/dal/datasource/redis";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
};

export async function GET() {
  const [d1Ok, redisInfo] = await Promise.all([
    isD1Available().catch(() => false),
    redisDataSource.getDbInfo().catch(() => ({
      connected: false,
      dbsize: 0,
      urlConfigured: false,
      tokenConfigured: false,
      endpointMasked: "UNCONFIGURED",
    })),
  ]);

  const d1Configured = d1Ok;
  const redisConfigured = redisInfo.urlConfigured && redisInfo.tokenConfigured;
  const ok =
    (!redisConfigured || redisInfo.connected) &&
    true;

  return NextResponse.json(
    {
      ok,
      timestamp: new Date().toISOString(),
      d1: {
        available: d1Configured,
      },
      redis: {
        configured: redisConfigured,
        connected: redisInfo.connected,
      },
    },
    {
      status: ok ? 200 : 503,
      headers: NO_STORE_HEADERS,
    }
  );
}
