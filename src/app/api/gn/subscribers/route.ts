import { NextResponse } from "next/server";
import {
  deleteSubscriber,
  listSubscribers,
  setSubscriberStatus,
  upsertSubscriber,
  type SubscriberStatus,
} from "@/lib/gn/firebase-rest";
import { getOwnerSessionFromRequest } from "@/lib/gn/owner-auth";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
};

const EMAIL_RE = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,24}$/i;

async function requireOwner(request: Request) {
  const session = await getOwnerSessionFromRequest(request);
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized. Please sign in as owner." },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }
  return null;
}

export async function GET(request: Request) {
  const denied = await requireOwner(request);
  if (denied) return denied;
  try {
    const result = await listSubscribers();
    const activeCount = result.subscribers.filter(
      (s) => s.status === "active",
    ).length;
    const unsubscribedCount = result.subscribers.length - activeCount;

    return NextResponse.json(
      {
        ok: true,
        configured: result.configured,
        subscribers: result.subscribers,
        counts: {
          total: result.subscribers.length,
          active: activeCount,
          unsubscribed: unsubscribedCount,
        },
        syncedAt: new Date().toISOString(),
      },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load subscribers.";
    return NextResponse.json(
      { ok: false, error: message },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }
}

export async function POST(request: Request) {
  const denied = await requireOwner(request);
  if (denied) return denied;
  let email = "";
  try {
    const body = (await request.json()) as { email?: string };
    email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  if (!EMAIL_RE.test(email)) {
    return NextResponse.json(
      { ok: false, error: "Please enter a valid email address." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  try {
    const result = await upsertSubscriber(email, "manual");
    return NextResponse.json(
      {
        ok: true,
        subscriber: result.subscriber,
        existed: result.existed,
      },
      { status: result.existed ? 200 : 201, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not add subscriber.";
    return NextResponse.json(
      { ok: false, error: message },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }
}

export async function PATCH(request: Request) {
  const denied = await requireOwner(request);
  if (denied) return denied;
  let key = "";
  let status: SubscriberStatus | "" = "";

  try {
    const body = (await request.json()) as { key?: string; status?: string };
    key = typeof body.key === "string" ? body.key.trim() : "";
    status =
      body.status === "active" || body.status === "unsubscribed"
        ? body.status
        : "";
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  if (!key || !status) {
    return NextResponse.json(
      { ok: false, error: "Missing subscriber key or status." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  try {
    await setSubscriberStatus(key, status);
    return NextResponse.json(
      { ok: true, key, status },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not update subscriber.";
    return NextResponse.json(
      { ok: false, error: message },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }
}

export async function DELETE(request: Request) {
  const denied = await requireOwner(request);
  if (denied) return denied;
  const url = new URL(request.url);
  const key = (url.searchParams.get("key") || "").trim();

  if (!key) {
    return NextResponse.json(
      { ok: false, error: "Missing subscriber key." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  try {
    await deleteSubscriber(key);
    return NextResponse.json(
      { ok: true, key },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not delete subscriber.";
    return NextResponse.json(
      { ok: false, error: message },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }
}
