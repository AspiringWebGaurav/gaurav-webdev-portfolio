import { NextRequest } from "next/server";
import { handleAppOtpVerifyPost } from "@/lib/ecosystem/handlers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  return handleAppOtpVerifyPost(req, "send2me");
}
