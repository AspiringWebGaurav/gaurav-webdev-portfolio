import { NextRequest } from "next/server";
import { handleAppAdminMachinesGet } from "@/lib/ecosystem/handlers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  return handleAppAdminMachinesGet(req, "send2me");
}
