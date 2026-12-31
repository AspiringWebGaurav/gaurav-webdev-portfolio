import { NextResponse } from "next/server";
import { getOwnerSessionFromRequest } from "@/lib/gn/owner-auth";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
};

export async function GET(request: Request) {
  const session = await getOwnerSessionFromRequest(request);
  if (!session) {
    return NextResponse.json(
      { authenticated: false },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  }
  return NextResponse.json(
    { authenticated: true, expiresAt: session.exp },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}
