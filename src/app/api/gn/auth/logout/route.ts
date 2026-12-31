import { NextResponse } from "next/server";
import { appendHistoryEvent } from "@/lib/gn/history-store";
import { SESSION_COOKIE_NAME } from "@/lib/gn/owner-auth";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
};

export async function POST() {
  await appendHistoryEvent({
    category: "auth",
    action: "auth_logout",
    status: "ok",
    summary: "Owner signed out of GN Console",
  });
  const response = NextResponse.json(
    { ok: true },
    { status: 200, headers: NO_STORE_HEADERS },
  );
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
