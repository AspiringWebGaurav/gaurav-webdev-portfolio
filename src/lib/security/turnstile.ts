/**
 * Cloudflare Turnstile Server-Side Validation Helper
 */

const CLOUDFLARE_TEST_SECRET_KEY = "1x0000000000000000000000000000000AA";
const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export interface TurnstileVerificationOptions {
  hostnameHint?: string;
  secretKeyOverride?: string;
  expectedAction?: string | string[];
}

export interface TurnstileVerificationResult {
  success: boolean;
  error?: string;
  hostname?: string;
  action?: string;
}

function stripWrappingQuotes(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

async function readCloudflareEnvValue(key: string): Promise<string> {
  try {
    const mod = await import("@opennextjs/cloudflare");
    if (typeof mod.getCloudflareContext !== "function") return "";
    const ctx = await mod.getCloudflareContext({ async: true });
    const env = (ctx?.env ?? null) as Record<string, unknown> | null;
    const raw = env?.[key];
    return typeof raw === "string" ? stripWrappingQuotes(raw) : "";
  } catch {
    return "";
  }
}

async function resolveTurnstileSecret(
  hostnameHint?: string,
  secretKeyOverride?: string,
  token?: string
): Promise<string> {
  const configured = stripWrappingQuotes(
    secretKeyOverride?.trim() ||
      process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY ||
      process.env.TURNSTILE_SECRET ||
      process.env.TURNSTILE_SECRET_KEY ||
      (await readCloudflareEnvValue("CLOUDFLARE_TURNSTILE_SECRET_KEY")) ||
      (await readCloudflareEnvValue("TURNSTILE_SECRET")) ||
      (await readCloudflareEnvValue("TURNSTILE_SECRET_KEY")) ||
      ""
  );

  const cleanHint = hostnameHint?.trim().toLowerCase() ?? "";
  const isLocalHost =
    cleanHint === "localhost" ||
    cleanHint === "127.0.0.1" ||
    cleanHint === "0.0.0.0" ||
    cleanHint.endsWith(".localhost");

  if (
    isLocalHost &&
    (process.env.NODE_ENV !== "production" || token === "XXXX.DUMMY.TOKEN.XXXX")
  ) {
    return CLOUDFLARE_TEST_SECRET_KEY;
  }

  return configured;
}

export async function verifyTurnstileToken(
  token: string | undefined | null,
  remoteIp?: string,
  hostnameOrOptions?: string | TurnstileVerificationOptions
): Promise<TurnstileVerificationResult> {
  const hostnameHint =
    typeof hostnameOrOptions === "string"
      ? hostnameOrOptions
      : hostnameOrOptions?.hostnameHint;
  const secretKeyOverride =
    typeof hostnameOrOptions === "object" && hostnameOrOptions !== null
      ? hostnameOrOptions.secretKeyOverride
      : undefined;
  const expectedAction =
    typeof hostnameOrOptions === "object" && hostnameOrOptions !== null
      ? hostnameOrOptions.expectedAction
      : undefined;

  if (typeof token !== "string" || token.trim().length === 0) {
    return {
      success: false,
      error: "Please complete the security check before sending your inquiry.",
    };
  }

  const cleanToken = token.trim();
  if (cleanToken.length > 2048) {
    return {
      success: false,
      error: "Security verification token is invalid.",
    };
  }

  const secret = await resolveTurnstileSecret(hostnameHint, secretKeyOverride, cleanToken);
  if (!secret) {
    return {
      success: false,
      error: "Security verification is not configured on the server.",
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const form = new URLSearchParams();
    form.set("secret", secret);
    form.set("response", cleanToken);
    if (remoteIp && remoteIp !== "unknown") {
      form.set("remoteip", remoteIp);
    }

    const res = await fetch(SITEVERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
      signal: controller.signal,
    });

    if (!res.ok) {
      return {
        success: false,
        error: "Security verification service returned an unexpected status.",
      };
    }

    const data = (await res.json()) as {
      success?: boolean;
      hostname?: string;
      action?: string;
      "error-codes"?: string[];
    };

    if (!data.success) {
      return {
        success: false,
        error: "Security check failed or expired. Please verify again.",
      };
    }

    const returnedHostname = data.hostname?.trim().toLowerCase() ?? "";
    const isUsingLocalTestKey = secret === CLOUDFLARE_TEST_SECRET_KEY;

    if (!isUsingLocalTestKey) {
      const allowedHostnames = new Set<string>();
      if (hostnameHint) allowedHostnames.add(hostnameHint.trim().toLowerCase());

      const envAllowed = process.env.CLOUDFLARE_TURNSTILE_ALLOWED_HOSTNAMES ?? "";
      for (const raw of envAllowed.split(",")) {
        const clean = raw.trim().toLowerCase();
        if (clean) allowedHostnames.add(clean);
      }

      for (const envUrl of [process.env.APP_URL, process.env.NEXT_PUBLIC_APP_URL]) {
        if (!envUrl) continue;
        try {
          const parsed = new URL(envUrl.trim());
          if (parsed.hostname) allowedHostnames.add(parsed.hostname.toLowerCase());
        } catch {
          // ignore malformed URL env var
        }
      }

      if (!returnedHostname || (allowedHostnames.size > 0 && !allowedHostnames.has(returnedHostname))) {
        return {
          success: false,
          error: "Security verification hostname mismatch.",
        };
      }
    } else if (
      returnedHostname &&
      !["example.com", "localhost", "127.0.0.1", "0.0.0.0"].includes(returnedHostname)
    ) {
      return {
        success: false,
        error: "Security verification hostname mismatch.",
      };
    }

    if (expectedAction && data.action) {
      const allowedActions = Array.isArray(expectedAction)
        ? expectedAction
        : [expectedAction];
      if (!allowedActions.includes(data.action)) {
        return {
          success: false,
          error: "Security verification action mismatch.",
        };
      }
    }

    return {
      success: true,
      hostname: data.hostname,
      action: data.action,
    };
  } catch {
    return {
      success: false,
      error: "Security verification timed out. Please try again.",
    };
  } finally {
    clearTimeout(timeout);
  }
}
