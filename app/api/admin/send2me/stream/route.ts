import { NextRequest } from "next/server";
import { handleAppAdminStreamGet } from "@/lib/ecosystem/handlers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 300;

export async function GET(req: NextRequest) {
  return handleAppAdminStreamGet(req, "send2me");
}
