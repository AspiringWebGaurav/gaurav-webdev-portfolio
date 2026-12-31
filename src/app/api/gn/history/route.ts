import { NextResponse } from "next/server";
import { clearHistoryEvents, listHistoryEvents } from "@/lib/gn/history-store";
import { getOwnerSessionFromRequest } from "@/lib/gn/owner-auth";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
};

export async function GET(request: Request) {
  const session = await getOwnerSessionFromRequest(request);
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  try {
    const events = await listHistoryEvents(150);
    return NextResponse.json(
      { ok: true, events },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error ? error.message : "Could not load history.",
      },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }
}

export async function DELETE(request: Request) {
  const session = await getOwnerSessionFromRequest(request);
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  try {
    await clearHistoryEvents();
    return NextResponse.json(
      { ok: true },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error ? error.message : "Could not clear history.",
      },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }
}
