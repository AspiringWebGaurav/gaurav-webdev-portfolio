import { NextRequest } from "next/server";
import { handleAppClientStream } from "@/lib/ecosystem/handlers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 300;

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ hwid: string }> }
) {
  const { hwid } = await context.params;
  return handleAppClientStream(req, hwid, "send2me");
}
