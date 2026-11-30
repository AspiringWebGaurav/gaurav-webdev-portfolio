import { NextRequest } from "next/server";
import {
  handleAppAdminSessionDelete,
  handleAppAdminSessionGet,
  handleAppAdminSessionPost,
} from "@/lib/ecosystem/handlers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  return handleAppAdminSessionGet(req, "send2me");
}

export async function POST(req: NextRequest) {
  return handleAppAdminSessionPost(req, "send2me");
}

export async function DELETE(req: NextRequest) {
  return handleAppAdminSessionDelete(req, "send2me");
}
