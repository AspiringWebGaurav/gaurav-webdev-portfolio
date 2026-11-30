import { NextRequest } from "next/server";
import {
  handleAppAdminNoticesDelete,
  handleAppAdminNoticesGet,
  handleAppAdminNoticesPatch,
  handleAppAdminNoticesPost,
} from "@/lib/ecosystem/handlers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  return handleAppAdminNoticesGet(req, "send2me");
}

export async function POST(req: NextRequest) {
  return handleAppAdminNoticesPost(req, "send2me");
}

export async function PATCH(req: NextRequest) {
  return handleAppAdminNoticesPatch(req, "send2me");
}

export async function DELETE(req: NextRequest) {
  return handleAppAdminNoticesDelete(req, "send2me");
}
