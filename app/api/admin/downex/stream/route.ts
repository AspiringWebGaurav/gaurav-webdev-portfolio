import { NextRequest } from "next/server";
import { getAdminDb } from "@/lib/admin/firebase-admin";
import { getVerifiedAdminSessionFromRequest } from "@/lib/admin/auth";
import { createAppAdminSseResponse } from "@/lib/ecosystem/sse-hub";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 300;

export async function GET(req: NextRequest) {
  const session = await getVerifiedAdminSessionFromRequest(req);

  if (!session) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  return createAppAdminSseResponse(getAdminDb(), {
    appKey: "downex",
    rtdbBase: "ecosystem/apps/downex",
    onSignalAbort: req.signal,
  });
}
