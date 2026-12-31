export interface ErrorReportPayload {
  source: string;
  name: string;
  message: string;
  digest?: string;
  timestamp: string;
  meta?: Record<string, unknown>;
}

/**
 * Local-first structured error reporter (zero cloud dependencies).
 * Emits sanitized structured JSON to console/Cloudflare Workers logs.
 */
export function reportRuntimeError(
  source: string,
  error: unknown,
  meta?: Record<string, unknown>
): ErrorReportPayload {
  const errObj = error instanceof Error ? error : null;
  const digest =
    error && typeof error === "object" && "digest" in error
      ? String((error as { digest?: unknown }).digest ?? "")
      : undefined;

  const payload: ErrorReportPayload = {
    source,
    name: errObj?.name || "UnknownError",
    message: errObj?.message || String(error),
    ...(digest ? { digest } : {}),
    timestamp: new Date().toISOString(),
    ...(meta && Object.keys(meta).length > 0 ? { meta } : {}),
  };

  console.error("[ERROR-TRACK]", JSON.stringify(payload));
  return payload;
}
