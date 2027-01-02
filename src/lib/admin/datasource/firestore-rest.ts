/**
 * Pure HTTPS Firestore REST API Client for Cloudflare Workers (workerd)
 *
 * - ZERO firebase-admin / @grpc/grpc-js / protobufjs imports
 * - ZERO eval() / new Function() (100% compliant with workerd CSP)
 * - Uses Web Crypto (crypto.subtle) RS256 JWT signing + Google OAuth2 token endpoint
 * - Strict per-request AbortSignal timeouts so Workers never hang
 */

interface CachedToken {
  accessToken: string;
  expiresAt: number;
}

const tokenCache: { current: CachedToken | null } = { current: null };

function base64UrlEncode(input: Uint8Array | string): string {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : input;
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const cleaned = pem
    .replace(/\\n/g, "\n")
    .replace(/-----BEGIN [^-]+-----/g, "")
    .replace(/-----END [^-]+-----/g, "")
    .replace(/\s+/g, "");
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function getServiceAccountConfig(): {
  projectId: string;
  clientEmail: string;
  privateKey: string;
} {
  const projectId =
    process.env.FIREBASE_ADMIN_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    "";
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL || "";
  const privateKey = (process.env.FIREBASE_ADMIN_PRIVATE_KEY || "").replace(/\\n/g, "\n");

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error(
      "Missing Firebase Admin credentials (FIREBASE_ADMIN_PROJECT_ID / CLIENT_EMAIL / PRIVATE_KEY)."
    );
  }

  return { projectId, clientEmail, privateKey };
}

async function getGoogleAccessToken(): Promise<{ accessToken: string; projectId: string }> {
  const { projectId, clientEmail, privateKey } = getServiceAccountConfig();
  const nowSec = Math.floor(Date.now() / 1000);

  if (tokenCache.current && tokenCache.current.expiresAt > nowSec + 60) {
    return { accessToken: tokenCache.current.accessToken, projectId };
  }

  const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64UrlEncode(
    JSON.stringify({
      iss: clientEmail,
      scope: "https://www.googleapis.com/auth/datastore",
      aud: "https://oauth2.googleapis.com/token",
      iat: nowSec,
      exp: nowSec + 3600,
    })
  );
  const signingInput = `${header}.${claim}`;

  const cryptoKey = await crypto.subtle.importKey(
    "pkcs8",
    pemToArrayBuffer(privateKey),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    cryptoKey,
    new TextEncoder().encode(signingInput)
  );
  const assertion = `${signingInput}.${base64UrlEncode(new Uint8Array(signature))}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Google OAuth token exchange failed (${res.status}): ${errText.slice(0, 200)}`);
  }

  const json = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!json.access_token) {
    throw new Error("Google OAuth token response missing access_token.");
  }

  tokenCache.current = {
    accessToken: json.access_token,
    expiresAt: nowSec + (json.expires_in || 3600),
  };

  return { accessToken: json.access_token, projectId };
}

type FirestoreValue = {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  nullValue?: null;
  timestampValue?: string;
  arrayValue?: { values?: FirestoreValue[] };
  mapValue?: { fields?: Record<string, FirestoreValue> };
};

function decodeFirestoreValue(val: FirestoreValue | undefined): unknown {
  if (!val) return undefined;
  if ("stringValue" in val) return val.stringValue;
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return val.doubleValue;
  if ("booleanValue" in val) return val.booleanValue;
  if ("nullValue" in val) return null;
  if ("timestampValue" in val) return val.timestampValue;
  if ("arrayValue" in val) {
    return (val.arrayValue?.values || []).map((v) => decodeFirestoreValue(v));
  }
  if ("mapValue" in val) {
    const out: Record<string, unknown> = {};
    const fields = val.mapValue?.fields || {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return undefined;
}

function decodeFirestoreDoc(doc: { name?: string; fields?: Record<string, FirestoreValue> }): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (doc.name) {
    const parts = doc.name.split("/");
    out.id = parts[parts.length - 1];
  }
  const fields = doc.fields || {};
  for (const [k, v] of Object.entries(fields)) {
    out[k] = decodeFirestoreValue(v);
  }
  return out;
}

/**
 * Lists documents from a Firestore collection or subcollection path via pure REST API.
 * Example paths:
 *   "inquiries"
 *   "legal_notification_jobs"
 *   "legal_notification_jobs/job_123/recipients"
 */
export async function listFirestoreRestDocuments<T = Record<string, unknown>>(
  collectionPath: string,
  options?: { pageSize?: number; maxDocs?: number }
): Promise<T[]> {
  const { accessToken, projectId } = await getGoogleAccessToken();
  const pageSize = Math.min(options?.pageSize || 300, 300);
  const maxDocs = options?.maxDocs || 1000;

  const docs: T[] = [];
  let pageToken: string | undefined;

  while (docs.length < maxDocs) {
    const url = new URL(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/${collectionPath}`
    );
    url.searchParams.set("pageSize", String(pageSize));
    if (pageToken) {
      url.searchParams.set("pageToken", pageToken);
    }

    const res = await fetch(url.toString(), {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(8000),
    });

    if (res.status === 404) {
      return docs;
    }

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Firestore REST list ${collectionPath} failed (${res.status}): ${errText.slice(0, 200)}`);
    }

    const json = (await res.json()) as {
      documents?: Array<{ name?: string; fields?: Record<string, FirestoreValue> }>;
      nextPageToken?: string;
    };

    for (const rawDoc of json.documents || []) {
      docs.push(decodeFirestoreDoc(rawDoc) as T);
      if (docs.length >= maxDocs) break;
    }

    if (!json.nextPageToken) break;
    pageToken = json.nextPageToken;
  }

  return docs;
}
