import { NextRequest } from "next/server";
import { handleAppAdminAuthCallbackGet } from "@/lib/ecosystem/handlers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  return handleAppAdminAuthCallbackGet(req, "send2me");
}
