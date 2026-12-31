import { NextResponse } from "next/server";
import { getOwnerSessionFromRequest } from "@/lib/gn/owner-auth";
import { syncPortfolioSubscribers } from "@/lib/gn/portfolio-sync";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
};

export async function POST(request: Request) {
  const session = await getOwnerSessionFromRequest(request);
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized. Please sign in as owner." },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }
  try {
    const result = await syncPortfolioSubscribers();
    return NextResponse.json(result, { status: 200, headers: NO_STORE_HEADERS });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Portfolio sync failed.";
    return NextResponse.json(
      { ok: false, error: message },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }
}
