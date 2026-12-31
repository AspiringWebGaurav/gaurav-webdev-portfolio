import { getFirebaseAccessToken } from "@/lib/gn/firebase-auth";
import {
  fetchWithTimeout,
  getDatabaseUrl,
  rtdbBreaker,
} from "@/lib/gn/resilience";

export type HistoryCategory = "email" | "auth" | "list" | "system";
export type HistoryStatus = "ok" | "warn" | "error";

export interface HistoryEvent {
  id: string;
  at: string;
  category: HistoryCategory;
  action: string;
  status: HistoryStatus;
  summary: string;
  detail?: string;
  meta?: Record<string, string | number | boolean>;
}

export interface AppendHistoryInput {
  category: HistoryCategory;
  action: string;
  status: HistoryStatus;
  summary: string;
  detail?: string;
  meta?: Record<string, string | number | boolean>;
}

function makeEventId(): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const rand = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `evt_${Date.now()}_${rand}`;
}

async function rtdbHistoryFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const dbUrl = getDatabaseUrl();
  if (!dbUrl) {
    throw new Error("FIREBASE_DATABASE_URL is not configured.");
  }
  return rtdbBreaker.run(async () => {
    const token = await getFirebaseAccessToken();
    const headers = new Headers(init.headers);
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    const res = await fetchWithTimeout(
      `${dbUrl}${path}`,
      { ...init, headers, cache: "no-store" },
      5000,
    );
    if (res.status >= 500) {
      throw new Error(`RTDB server error (HTTP ${res.status})`);
    }
    return res;
  });
}

/**
 * Best-effort persistent audit event logger stored in Firebase RTDB `/newsletter/history`.
 * Never throws so logging issues can never break auth or email delivery.
 */
export async function appendHistoryEvent(
  input: AppendHistoryInput,
): Promise<void> {
  const dbUrl = getDatabaseUrl();
  if (!dbUrl) return;

  const id = makeEventId();
  const event: HistoryEvent = {
    id,
    at: new Date().toISOString(),
    category: input.category,
    action: input.action,
    status: input.status,
    summary: input.summary,
    ...(input.detail ? { detail: input.detail.slice(0, 500) } : {}),
    ...(input.meta ? { meta: input.meta } : {}),
  };

  try {
    await rtdbHistoryFetch(`/newsletter/history/${id}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(event),
    });
  } catch {
    // Non-fatal: skip quietly if RTDB is temporarily unreachable.
  }
}

export async function listHistoryEvents(limit = 150): Promise<HistoryEvent[]> {
  const dbUrl = getDatabaseUrl();
  if (!dbUrl) return [];

  const res = await rtdbHistoryFetch("/newsletter/history.json", {
    method: "GET",
  });
  if (!res.ok) {
    throw new Error(`Could not read history (HTTP ${res.status})`);
  }

  const raw = (await res.json()) as Record<string, HistoryEvent> | null;
  if (!raw || typeof raw !== "object") return [];

  return Object.values(raw)
    .filter((entry): entry is HistoryEvent => Boolean(entry && entry.id && entry.at))
    .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0))
    .slice(0, limit);
}

export async function clearHistoryEvents(): Promise<void> {
  const dbUrl = getDatabaseUrl();
  if (!dbUrl) return;

  const res = await rtdbHistoryFetch("/newsletter/history.json", {
    method: "DELETE",
  });
  if (!res.ok) {
    throw new Error(`Could not clear history (HTTP ${res.status})`);
  }
}
