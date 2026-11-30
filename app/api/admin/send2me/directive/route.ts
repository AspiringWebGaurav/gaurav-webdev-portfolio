import { NextRequest } from "next/server";
import { handleAppAdminDirectivePost } from "@/lib/ecosystem/handlers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  return handleAppAdminDirectivePost(req, "send2me");
}
