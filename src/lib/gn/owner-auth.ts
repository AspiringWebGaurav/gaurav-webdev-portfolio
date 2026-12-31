import { getFirebaseAccessToken } from "@/lib/gn/firebase-auth";
import {
  emailBreaker,
  fetchWithTimeout,
  getDatabaseUrl,
  rtdbBreaker,
} from "@/lib/gn/resilience";

export const OWNER_EMAIL = "gauravpatil9262@gmail.com";
export const SESSION_COOKIE_NAME = "gn_owner_session";
export const OTP_TTL_MS = 5 * 60 * 1000;
export const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 hours
export const MAX_OTP_ATTEMPTS = 5;

const encoder = new TextEncoder();

export interface OwnerSessionPayload {
  email: string;
  iat: number;
  exp: number;
}

export interface StoredOtpChallenge {
  email: string;
  otpHash: string;
  salt: string;
  attempts: number;
  createdAt: number;
  expiresAt: number;
}

function getSigningSecret(): string {
  const candidates = [
    process.env.GN_SESSION_SECRET,
    process.env.UNSUBSCRIBE_SECRET,
    process.env.ADMIN_SESSION_SECRET,
    process.env.ADMIN_OTP_SECRET,
    process.env.RESUME_SESSION_SECRET,
  ];
  for (const raw of candidates) {
    const val = (raw || "").trim();
    if (val && !val.startsWith("${")) {
      return val;
    }
  }
  return "";
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function fromBase64Url(input: string): Uint8Array | null {
  try {
    const padded = input
      .replaceAll("-", "+")
      .replaceAll("_", "/")
      .padEnd(Math.ceil(input.length / 4) * 4, "=");
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export async function signOwnerSession(email: string): Promise<string> {
  const secret = getSigningSecret();
  if (!secret) {
    throw new Error("Missing signing secret for owner session.");
  }

  const now = Date.now();
  const payload: OwnerSessionPayload = {
    email: email.trim().toLowerCase(),
    iat: now,
    exp: now + SESSION_TTL_SECONDS * 1000,
  };
  const payloadB64 = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await importHmacKey(secret);
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(payloadB64));
  return `${payloadB64}.${toBase64Url(new Uint8Array(sig))}`;
}

export async function verifyOwnerSession(
  token: string | undefined | null,
): Promise<OwnerSessionPayload | null> {
  if (!token || typeof token !== "string") return null;
  const secret = getSigningSecret();
  if (!secret) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const sigBytes = fromBase64Url(sigB64);
  if (!sigBytes) return null;

  try {
    const key = await importHmacKey(secret);
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      new Uint8Array(sigBytes).buffer,
      encoder.encode(payloadB64),
    );
    if (!valid) return null;

    const payloadBytes = fromBase64Url(payloadB64);
    if (!payloadBytes) return null;

    const parsed = JSON.parse(
      new TextDecoder().decode(payloadBytes),
    ) as Partial<OwnerSessionPayload>;

    if (
      !parsed ||
      typeof parsed.email !== "string" ||
      parsed.email.trim().toLowerCase() !== OWNER_EMAIL ||
      typeof parsed.exp !== "number" ||
      Date.now() > parsed.exp
    ) {
      return null;
    }

    return {
      email: OWNER_EMAIL,
      iat: typeof parsed.iat === "number" ? parsed.iat : 0,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export function extractCookieValue(
  cookieHeader: string | null,
  name: string,
): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

export async function getOwnerSessionFromRequest(
  request: Request,
): Promise<OwnerSessionPayload | null> {
  const token = extractCookieValue(
    request.headers.get("cookie"),
    SESSION_COOKIE_NAME,
  );
  return verifyOwnerSession(token);
}

export function generateOtpCode(): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(100000 + (arr[0] % 900000));
}

export function generateRandomHex(bytesLength = 12): string {
  const arr = new Uint8Array(bytesLength);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function hashOtpCode(
  code: string,
  salt: string,
  challengeId: string,
): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    encoder.encode(`${code}:${salt}:${challengeId}`),
  );
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function rtdbAuthFetch(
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
      6000,
    );
    if (res.status >= 500) {
      throw new Error(`RTDB server error (HTTP ${res.status})`);
    }
    return res;
  });
}

export async function sendOwnerOtpEmail(otp: string): Promise<{
  ok: boolean;
  provider?: "RESEND" | "BREVO";
  error?: string;
}> {
  const senderEmail = (process.env.BREVO_SENDER_EMAIL || "hello@gauravpatil.site").trim();
  const senderName = (process.env.BREVO_SENDER_NAME || "Gaurav Patil").trim();
  const resendKey = (process.env.RESEND_API_KEY || "").trim();
  const brevoKey = (process.env.BREVO_API_KEY || "").trim();
  const isBrevoRestKey = brevoKey.startsWith("xkeysib-");

  const subject = `${otp} is your GN Console sign-in code`;
  const text = `Your one-time verification code for GN Console is ${otp}.\n\nThis code expires in 5 minutes. If you did not request it, ignore this email.`;
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${subject}</title>
  </head>
  <body style="margin:0;padding:18px 20px;background:#ffffff;color:#09090b;font-family:'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-variant-numeric:tabular-nums;">
    <div style="max-width:520px;">
      <div style="font-size:13px;font-weight:600;color:#09090b;padding-bottom:10px;border-bottom:1px solid #e4e4e7;">
        GN Console · Verification Code
      </div>
      <p style="margin:14px 0 10px;font-size:12px;line-height:1.5;color:#52525b;">
        Use this code to sign in as <strong>${OWNER_EMAIL}</strong>:
      </p>
      <div style="margin:0 0 12px;font-size:28px;font-weight:700;letter-spacing:0.2em;color:#09090b;">
        ${otp}
      </div>
      <div style="font-size:11px;line-height:1.5;color:#71717a;padding-bottom:12px;border-bottom:1px solid #e4e4e7;">
        Expires in 5 minutes. If you did not request this, ignore this email.
      </div>
      <div style="margin-top:10px;font-size:10px;color:#a1a1aa;">
        Gaurav Patil · <a href="https://gauravpatil.site/terms" style="color:#a1a1aa;text-decoration:underline;">Terms</a> · <a href="https://gauravpatil.site/privacy" style="color:#a1a1aa;text-decoration:underline;">Privacy</a>
      </div>
    </div>
  </body>
</html>`;

  // Prefer Resend HTTPS REST when configured (or when BREVO_API_KEY is an SMTP key)
  try {
    return await emailBreaker.run(async () => {
      if (resendKey && !isBrevoRestKey) {
        const res = await fetchWithTimeout(
          "https://api.resend.com/emails",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${resendKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              from: `${senderName} <${senderEmail}>`,
              to: [OWNER_EMAIL],
              subject,
              html,
              text,
            }),
          },
          8000,
        );
        if (res.status >= 500 || res.status === 429) {
          throw new Error(`Resend temporarily unavailable (HTTP ${res.status})`);
        }
        if (!res.ok) {
          const body = await res.text().catch(() => "");
          return {
            ok: false,
            provider: "RESEND" as const,
            error: `Resend failed (HTTP ${res.status})${body ? `: ${body.slice(0, 120)}` : ""}`,
          };
        }
        return { ok: true, provider: "RESEND" as const };
      }

      if (isBrevoRestKey) {
        const res = await fetchWithTimeout(
          "https://api.brevo.com/v3/smtp/email",
          {
            method: "POST",
            headers: {
              "api-key": brevoKey,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              sender: { name: senderName, email: senderEmail },
              to: [{ email: OWNER_EMAIL }],
              subject,
              htmlContent: html,
              textContent: text,
            }),
          },
          8000,
        );
        if (res.status >= 500 || res.status === 429) {
          throw new Error(`Brevo temporarily unavailable (HTTP ${res.status})`);
        }
        if (!res.ok) {
          return {
            ok: false,
            provider: "BREVO" as const,
            error: `Brevo failed (HTTP ${res.status})`,
          };
        }
        return { ok: true, provider: "BREVO" as const };
      }

      return {
        ok: false,
        error: "No REST email provider configured (set RESEND_API_KEY or Brevo REST key).",
      };
    });
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Email provider temporarily unavailable.",
    };
  }
}
