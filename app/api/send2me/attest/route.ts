import { NextRequest } from "next/server";
import {
  handleAppAttestOptions,
  handleAppAttestPost,
} from "@/lib/ecosystem/handlers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function OPTIONS() {
  return handleAppAttestOptions();
}

export async function POST(req: NextRequest) {
  return handleAppAttestPost(req, "send2me");
}
