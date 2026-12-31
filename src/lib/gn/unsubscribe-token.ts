const encoder = new TextEncoder();

export interface UnsubscribeTokenPayload {
  email: string;
  iat: number;
}

function getSigningSecret(): string {
  const candidates = [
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

export async function signUnsubscribeToken(email: string): Promise<string> {
  const secret = getSigningSecret();
  if (!secret) {
    throw new Error("Missing signing secret for unsubscribe tokens.");
  }

  const normalized = email.trim().toLowerCase();
  const payload: UnsubscribeTokenPayload = {
    email: normalized,
    iat: Date.now(),
  };
  const payloadBytes = encoder.encode(JSON.stringify(payload));
  const payloadB64 = toBase64Url(payloadBytes);

  const key = await importHmacKey(secret);
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(payloadB64));
  const sigB64 = toBase64Url(new Uint8Array(sig));

  return `${payloadB64}.${sigB64}`;
}

export async function verifyUnsubscribeToken(
  token: string,
): Promise<UnsubscribeTokenPayload | null> {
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

    const decoded = new TextDecoder().decode(payloadBytes);
    const parsed = JSON.parse(decoded) as Partial<UnsubscribeTokenPayload>;

    if (
      !parsed ||
      typeof parsed.email !== "string" ||
      !parsed.email.includes("@") ||
      typeof parsed.iat !== "number"
    ) {
      return null;
    }

    return {
      email: parsed.email.trim().toLowerCase(),
      iat: parsed.iat,
    };
  } catch {
    return null;
  }
}

export async function emailToSubscriberKey(email: string): Promise<string> {
  const normalized = email.trim().toLowerCase();
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(normalized));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);
}
