import { getFirebaseAccessToken } from "@/lib/gn/firebase-auth";
import {
  fetchWithTimeout,
  getDatabaseUrl,
  rtdbBreaker,
} from "@/lib/gn/resilience";
import { emailToSubscriberKey } from "@/lib/gn/unsubscribe-token";

export type SubscriberStatus = "active" | "unsubscribed";

export type SubscriberSource =
  | "manual"
  | "web"
  | "resume"
  | "portfolio"
  | "inquiry"
  | "recruiter"
  | "live_chat"
  | "talk";

export interface SubscriberRecord {
  email: string;
  status: SubscriberStatus;
  source?: SubscriberSource;
  subscribedAt?: string;
  unsubscribedAt?: string;
  resubscribedAt?: string;
}

export interface SubscriberItem extends SubscriberRecord {
  key: string;
}

export type UnsubscribeResult =
  | { state: "unsubscribed"; email: string }
  | { state: "already_unsubscribed"; email: string }
  | { state: "not_configured"; email: string }
  | { state: "error"; email: string };

const RTDB_TIMEOUT_MS = 6000;

async function rtdbFetch(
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
      RTDB_TIMEOUT_MS,
    );
    if (res.status >= 500) {
      throw new Error(`RTDB server error (HTTP ${res.status})`);
    }
    return res;
  });
}

export async function getSubscriberStatus(
  email: string,
): Promise<"active" | "unsubscribed" | "not_found" | "error"> {
  const normalized = email.trim().toLowerCase();
  const dbUrl = getDatabaseUrl();
  if (!dbUrl) return "not_found";

  const key = await emailToSubscriberKey(normalized);
  try {
    const res = await rtdbFetch(`/newsletter/subscribers/${key}.json`, {
      method: "GET",
    });
    if (!res.ok) return "error";
    const existing = (await res.json()) as SubscriberRecord | null;
    if (!existing) return "not_found";
    return existing.status === "unsubscribed" ? "unsubscribed" : "active";
  } catch {
    return "error";
  }
}

export async function unsubscribeByEmail(
  email: string,
): Promise<UnsubscribeResult> {
  const normalized = email.trim().toLowerCase();
  const dbUrl = getDatabaseUrl();

  if (!dbUrl) {
    return { state: "not_configured", email: normalized };
  }

  const key = await emailToSubscriberKey(normalized);
  const path = `/newsletter/subscribers/${key}.json`;

  try {
    const readRes = await rtdbFetch(path, { method: "GET" });

    if (!readRes.ok) {
      return { state: "error", email: normalized };
    }

    const existing = (await readRes.json()) as SubscriberRecord | null;

    if (existing && existing.status === "unsubscribed") {
      return { state: "already_unsubscribed", email: normalized };
    }

    const now = new Date().toISOString();
    const patchRes = await rtdbFetch(path, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: normalized,
        status: "unsubscribed",
        unsubscribedAt: now,
      }),
    });

    if (!patchRes.ok) {
      return { state: "error", email: normalized };
    }

    return { state: "unsubscribed", email: normalized };
  } catch {
    return { state: "error", email: normalized };
  }
}

export async function listSubscribers(): Promise<{
  ok: boolean;
  configured: boolean;
  subscribers: SubscriberItem[];
  error?: string;
}> {
  const dbUrl = getDatabaseUrl();
  if (!dbUrl) {
    return { ok: true, configured: false, subscribers: [] };
  }

  const res = await rtdbFetch("/newsletter/subscribers.json", { method: "GET" });

  if (!res.ok) {
    throw new Error(`Database responded with HTTP ${res.status}`);
  }

  const raw = (await res.json()) as Record<string, SubscriberRecord | null> | null;
  if (!raw || typeof raw !== "object") {
    return { ok: true, configured: true, subscribers: [] };
  }

  const subscribers: SubscriberItem[] = Object.entries(raw)
    .filter((entry): entry is [string, SubscriberRecord] => {
      const value = entry[1];
      return Boolean(value && typeof value.email === "string");
    })
    .map(([key, value]): SubscriberItem => ({
      key,
      email: value.email.trim().toLowerCase(),
      status: value.status === "unsubscribed" ? "unsubscribed" : "active",
      source:
        value.source === "manual" ||
        value.source === "resume" ||
        value.source === "inquiry" ||
        value.source === "recruiter" ||
        value.source === "live_chat" ||
        value.source === "talk" ||
        value.source === "portfolio" ||
        value.source === "web"
          ? value.source
          : "web",
      subscribedAt: value.subscribedAt,
      unsubscribedAt: value.unsubscribedAt,
      resubscribedAt: value.resubscribedAt,
    }))
    .sort((a, b) => {
      const aTime = Date.parse(a.resubscribedAt || a.unsubscribedAt || a.subscribedAt || "") || 0;
      const bTime = Date.parse(b.resubscribedAt || b.unsubscribedAt || b.subscribedAt || "") || 0;
      return bTime - aTime;
    });

  return { ok: true, configured: true, subscribers };
}

export async function upsertSubscriber(
  email: string,
  source: "manual" | "web" = "manual",
): Promise<{ ok: boolean; subscriber: SubscriberItem; existed: boolean }> {
  const normalized = email.trim().toLowerCase();
  const dbUrl = getDatabaseUrl();
  if (!dbUrl) {
    throw new Error("FIREBASE_DATABASE_URL is not configured.");
  }

  const key = await emailToSubscriberKey(normalized);
  const path = `/newsletter/subscribers/${key}.json`;

  const existingRes = await rtdbFetch(path, { method: "GET" });
  if (!existingRes.ok) {
    throw new Error(`Database read failed (HTTP ${existingRes.status})`);
  }

  const existing = (await existingRes.json()) as SubscriberRecord | null;
  const now = new Date().toISOString();

  const payload: SubscriberRecord = existing
    ? {
        email: normalized,
        status: "active",
        source: existing.source ?? source,
        subscribedAt: existing.subscribedAt ?? now,
        resubscribedAt: existing.status === "unsubscribed" ? now : existing.resubscribedAt,
      }
    : {
        email: normalized,
        status: "active",
        source,
        subscribedAt: now,
      };

  const writeRes = await rtdbFetch(path, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!writeRes.ok) {
    throw new Error(`Database write failed (HTTP ${writeRes.status})`);
  }

  return {
    ok: true,
    existed: Boolean(existing),
    subscriber: { key, ...payload },
  };
}

export async function setSubscriberStatus(
  key: string,
  status: SubscriberStatus,
): Promise<{ ok: boolean }> {
  const dbUrl = getDatabaseUrl();
  if (!dbUrl) {
    throw new Error("FIREBASE_DATABASE_URL is not configured.");
  }

  const now = new Date().toISOString();
  const patch =
    status === "unsubscribed"
      ? { status: "unsubscribed", unsubscribedAt: now }
      : { status: "active", resubscribedAt: now };

  const res = await rtdbFetch(
    `/newsletter/subscribers/${encodeURIComponent(key)}.json`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    },
  );

  if (!res.ok) {
    throw new Error(`Database update failed (HTTP ${res.status})`);
  }
  return { ok: true };
}

export async function deleteSubscriber(key: string): Promise<{ ok: boolean }> {
  const dbUrl = getDatabaseUrl();
  if (!dbUrl) {
    throw new Error("FIREBASE_DATABASE_URL is not configured.");
  }

  const res = await rtdbFetch(
    `/newsletter/subscribers/${encodeURIComponent(key)}.json`,
    { method: "DELETE" },
  );

  if (!res.ok) {
    throw new Error(`Database delete failed (HTTP ${res.status})`);
  }
  return { ok: true };
}
