import { NextResponse } from "next/server";
import { unsubscribeByEmail } from "@/lib/gn/firebase-rest";
import { verifyUnsubscribeToken } from "@/lib/gn/unsubscribe-token";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
};

async function handleUnsubscribe(token: string) {
  const payload = await verifyUnsubscribeToken(token);
  if (!payload) {
    return NextResponse.json(
      { ok: false, state: "invalid", message: "Invalid or expired unsubscribe link." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const result = await unsubscribeByEmail(payload.email);

  if (result.state === "error") {
    return NextResponse.json(
      { ok: false, state: "error", message: "Could not process unsubscribe right now." },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }

  if (result.state === "already_unsubscribed") {
    return NextResponse.json(
      { ok: true, state: "already_unsubscribed", message: "Already unsubscribed." },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    { ok: true, state: result.state, message: "You have been unsubscribed." },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  let token = url.searchParams.get("token") || "";

  if (!token) {
    try {
      const contentType = request.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const body = (await request.json()) as { token?: string };
        token = typeof body.token === "string" ? body.token : "";
      } else if (contentType.includes("application/x-www-form-urlencoded")) {
        const form = await request.formData();
        const raw = form.get("token");
        token = typeof raw === "string" ? raw : "";
      }
    } catch {
      token = "";
    }
  }

  return handleUnsubscribe(token);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token") || "";
  return handleUnsubscribe(token);
}
