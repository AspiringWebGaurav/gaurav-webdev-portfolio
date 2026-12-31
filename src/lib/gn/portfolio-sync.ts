import { getFirebaseAccessToken } from "@/lib/gn/firebase-auth";
import {
  listSubscribers,
  type SubscriberRecord,
  type SubscriberSource,
} from "@/lib/gn/firebase-rest";
import {
  fetchWithTimeout,
  firestoreBreaker,
  getDatabaseUrl,
  rtdbBreaker,
} from "@/lib/gn/resilience";
import { emailToSubscriberKey } from "@/lib/gn/unsubscribe-token";

const EMAIL_RE = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,24}$/i;
const SYNC_TIMEOUT_MS = 6000;

const PORTFOLIO_SOURCES: { collection: string; source: SubscriberSource }[] = [
  { collection: "inquiries", source: "inquiry" },
  { collection: "recruiter_profiles", source: "recruiter" },
  { collection: "recruiter_challenges", source: "recruiter" },
  { collection: "recruiter_activity", source: "recruiter" },
  { collection: "portfolio_live_chat_threads", source: "live_chat" },
  { collection: "live_chat_challenges", source: "live_chat" },
  { collection: "talk_otp_challenges", source: "talk" },
];

interface FirestoreValue {
  stringValue?: string;
  mapValue?: { fields?: Record<string, FirestoreValue> };
  arrayValue?: { values?: FirestoreValue[] };
}

interface FirestoreDocument {
  name: string;
  fields?: Record<string, FirestoreValue>;
}

function extractEmailsFromValue(val: FirestoreValue | undefined, out: Set<string>) {
  if (!val || typeof val !== "object") return;
  if (typeof val.stringValue === "string") {
    const trimmed = val.stringValue.trim().toLowerCase();
    if (EMAIL_RE.test(trimmed)) out.add(trimmed);
    return;
  }
  if (val.mapValue?.fields) {
    for (const child of Object.values(val.mapValue.fields)) {
      extractEmailsFromValue(child, out);
    }
    return;
  }
  if (Array.isArray(val.arrayValue?.values)) {
    for (const child of val.arrayValue.values) {
      extractEmailsFromValue(child, out);
    }
  }
}

export async function syncPortfolioSubscribers(): Promise<{
  ok: boolean;
  discovered: number;
  added: number;
  skippedExisting: number;
  skippedUnsubscribed: number;
}> {
  const projectId = (
    process.env.FIREBASE_ADMIN_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    ""
  ).trim();
  const dbUrl = getDatabaseUrl();

  if (!projectId || !dbUrl) {
    throw new Error("Firebase project or database URL is not configured.");
  }

  const token = await getFirebaseAccessToken();
  if (!token) {
    throw new Error("Firebase service account credentials are missing.");
  }

  const authHeaders = { Authorization: `Bearer ${token}` };
  const fsBase = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents`;

  const senderEmail = (process.env.BREVO_SENDER_EMAIL || "").trim().toLowerCase();

  // Read all portfolio service collections in parallel (circuit-breaker protected) + current RTDB list
  const [collectionResults, currentList] = await Promise.all([
    firestoreBreaker.run(() =>
      Promise.all(
        PORTFOLIO_SOURCES.map(async ({ collection, source }) => {
          const res = await fetchWithTimeout(
            `${fsBase}/${encodeURIComponent(collection)}?pageSize=300`,
            { method: "GET", headers: authHeaders, cache: "no-store" },
            SYNC_TIMEOUT_MS,
          );
          if (res.status >= 500) {
            throw new Error(`Firestore ${collection} failed (HTTP ${res.status})`);
          }
          if (!res.ok) {
            return { source, emails: new Set<string>() };
          }
          const json = (await res.json()) as { documents?: FirestoreDocument[] };
          const emails = new Set<string>();
          for (const doc of json.documents ?? []) {
            if (doc.fields) {
              for (const field of Object.values(doc.fields)) {
                extractEmailsFromValue(field, emails);
              }
            }
          }
          return { source, emails };
        }),
      ),
    ),
    listSubscribers(),
  ]);

  const discovered = new Map<string, SubscriberSource>();
  for (const { source, emails } of collectionResults) {
    for (const email of emails) {
      if (senderEmail && email === senderEmail) continue;
      if (!discovered.has(email)) {
        discovered.set(email, source);
      }
    }
  }

  const existingByEmail = new Map(
    currentList.subscribers.map((item) => [item.email.toLowerCase(), item]),
  );

  const now = new Date().toISOString();
  const patchBody: Record<string, SubscriberRecord> = {};
  let added = 0;
  let skippedExisting = 0;
  let skippedUnsubscribed = 0;

  for (const [email, source] of discovered.entries()) {
    const existing = existingByEmail.get(email);
    if (existing) {
      if (existing.status === "unsubscribed") {
        skippedUnsubscribed += 1;
      } else {
        skippedExisting += 1;
      }
      continue;
    }

    const key = await emailToSubscriberKey(email);
    patchBody[key] = {
      email,
      status: "active",
      source,
      subscribedAt: now,
    };
    added += 1;
  }

  if (added > 0) {
    await rtdbBreaker.run(async () => {
      const writeRes = await fetchWithTimeout(
        `${dbUrl}/newsletter/subscribers.json`,
        {
          method: "PATCH",
          headers: {
            ...authHeaders,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(patchBody),
          cache: "no-store",
        },
        SYNC_TIMEOUT_MS,
      );

      if (!writeRes.ok) {
        throw new Error(`Failed to write synced subscribers (HTTP ${writeRes.status})`);
      }
    });
  }

  return {
    ok: true,
    discovered: discovered.size,
    added,
    skippedExisting,
    skippedUnsubscribed,
  };
}
