import { fetchWithTimeout, oauthBreaker } from "@/lib/gn/resilience";

const TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const SCOPES = [
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/firebase.database",
  "https://www.googleapis.com/auth/datastore",
].join(" ");

interface CachedToken {
  accessToken: string;
  expiresAtMs: number;
}

let cachedToken: CachedToken | null = null;

function base64UrlEncode(input: string | Uint8Array): string {
  const bytes =
    typeof input === "string" ? new TextEncoder().encode(input) : input;
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const normalized = pem.replace(/\\n/g, "\n");
  const stripped = normalized
    .replace(/-----BEGIN PRIVATE KEY-----/g, "")
    .replace(/-----END PRIVATE KEY-----/g, "")
    .replace(/\s+/g, "");
  const binary = atob(stripped);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function getServiceAccountCredentials(): {
  clientEmail: string;
  privateKey: string;
} | null {
  const clientEmail = (process.env.FIREBASE_ADMIN_CLIENT_EMAIL || "").trim();
  const privateKey = (process.env.FIREBASE_ADMIN_PRIVATE_KEY || "").trim();
  if (!clientEmail || !privateKey) return null;
  return { clientEmail, privateKey };
}

export async function getFirebaseAccessToken(): Promise<string | null> {
  if (cachedToken && Date.now() < cachedToken.expiresAtMs - 60_000) {
    return cachedToken.accessToken;
  }

  const creds = getServiceAccountCredentials();
  if (!creds) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  const headerB64 = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claimB64 = base64UrlEncode(
    JSON.stringify({
      iss: creds.clientEmail,
      scope: SCOPES,
      aud: TOKEN_ENDPOINT,
      iat: nowSec,
      exp: nowSec + 3600,
    }),
  );
  const signingInput = `${headerB64}.${claimB64}`;

  const cryptoKey = await crypto.subtle.importKey(
    "pkcs8",
    pemToArrayBuffer(creds.privateKey),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );

  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    cryptoKey,
    new TextEncoder().encode(signingInput),
  );
  const jwt = `${signingInput}.${base64UrlEncode(new Uint8Array(signature))}`;

  return oauthBreaker.run(async () => {
    const res = await fetchWithTimeout(
      TOKEN_ENDPOINT,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
          assertion: jwt,
        }).toString(),
        cache: "no-store",
      },
      6000,
    );

    if (!res.ok) {
      throw new Error(`Firebase OAuth token exchange failed (HTTP ${res.status})`);
    }

    const json = (await res.json()) as {
      access_token?: string;
      expires_in?: number;
    };
    if (!json.access_token) {
      throw new Error("Firebase OAuth response missing access_token");
    }

    cachedToken = {
      accessToken: json.access_token,
      expiresAtMs: Date.now() + (json.expires_in ?? 3600) * 1000,
    };
    return cachedToken.accessToken;
  });
}
