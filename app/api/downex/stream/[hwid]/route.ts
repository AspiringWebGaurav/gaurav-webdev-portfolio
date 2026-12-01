import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/admin/firebase-admin";
import { isValidDownexHwid, normalizeDownexHwid } from "@/lib/downex/machines";
import { createAppClientSseResponse } from "@/lib/ecosystem/sse-hub";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 300;

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ hwid: string }> }
) {
  const { hwid: rawHwid } = await context.params;
  const hwid = normalizeDownexHwid(rawHwid);

  if (!isValidDownexHwid(hwid)) {
    return NextResponse.json({ error: "Invalid hardware ID" }, { status: 400 });
  }

  const clientIp =
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";

  return createAppClientSseResponse(getAdminDb(), {
    hwid,
    rtdbBase: "ecosystem/apps/downex",
    clientIp,
    corsHeaders: { "Access-Control-Allow-Origin": "*" },
    includeMachineStatusEvent: false,
    onSignalAbort: req.signal,
  });
}
