import { NextRequest } from "next/server";
import { handleAppOtpSendPost } from "@/lib/ecosystem/handlers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  return handleAppOtpSendPost(req, "send2me");
}
