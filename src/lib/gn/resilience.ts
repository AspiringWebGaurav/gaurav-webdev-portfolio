export type CircuitState = "closed" | "open" | "half-open";

export interface CircuitSnapshot {
  state: CircuitState;
  failures: number;
  nextRetryAt: number | null;
  lastError: string | null;
}

export class RequestTimeoutError extends Error {
  constructor(timeoutMs: number) {
    super(`Request timed out after ${timeoutMs}ms`);
    this.name = "RequestTimeoutError";
  }
}

export class CircuitOpenError extends Error {
  retryAfterMs: number;
  constructor(retryAfterMs: number) {
    super(`Circuit breaker open; retry in ${Math.ceil(retryAfterMs / 1000)}s`);
    this.name = "CircuitOpenError";
    this.retryAfterMs = retryAfterMs;
  }
}

export async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 6000,
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const callerSignal = init.signal;
  const onCallerAbort = () => controller.abort();
  if (callerSignal) {
    if (callerSignal.aborted) {
      clearTimeout(timeoutId);
      controller.abort();
    } else {
      callerSignal.addEventListener("abort", onCallerAbort, { once: true });
    }
  }

  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted && !callerSignal?.aborted) {
      throw new RequestTimeoutError(timeoutMs);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
    if (callerSignal) {
      callerSignal.removeEventListener("abort", onCallerAbort);
    }
  }
}

export class CircuitBreaker {
  private state: CircuitState = "closed";
  private failures = 0;
  private nextRetryAt: number | null = null;
  private lastError: string | null = null;

  constructor(
    private readonly failureThreshold = 3,
    private readonly cooldownMs = 30_000,
  ) {}

  snapshot(): CircuitSnapshot {
    if (
      this.state === "open" &&
      this.nextRetryAt !== null &&
      Date.now() >= this.nextRetryAt
    ) {
      return {
        state: "half-open",
        failures: this.failures,
        nextRetryAt: this.nextRetryAt,
        lastError: this.lastError,
      };
    }
    return {
      state: this.state,
      failures: this.failures,
      nextRetryAt: this.nextRetryAt,
      lastError: this.lastError,
    };
  }

  async run<T>(operation: () => Promise<T>): Promise<T> {
    const now = Date.now();

    if (this.state === "open") {
      if (this.nextRetryAt !== null && now < this.nextRetryAt) {
        throw new CircuitOpenError(this.nextRetryAt - now);
      }
      this.state = "half-open";
    }

    try {
      const result = await operation();
      this.reset();
      return result;
    } catch (error) {
      this.failures += 1;
      this.lastError =
        error instanceof Error ? error.message : "Network request failed";

      if (this.state === "half-open" || this.failures >= this.failureThreshold) {
        this.state = "open";
        this.nextRetryAt = Date.now() + this.cooldownMs;
      }
      throw error;
    }
  }

  reset() {
    this.state = "closed";
    this.failures = 0;
    this.nextRetryAt = null;
    this.lastError = null;
  }
}

/**
 * Shared Firebase RTDB base URL resolver (single source of truth).
 */
export function getDatabaseUrl(): string | null {
  const raw =
    process.env.FIREBASE_DATABASE_URL ||
    process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
    "";
  const cleaned = raw.trim().replace(/\/+$/, "");
  return cleaned || null;
}

/**
 * Isolate-scoped circuit breakers protecting upstream Cloudflare subrequests.
 * After 3 consecutive failures, calls fail fast for 30s without burning Worker quota.
 */
export const rtdbBreaker = new CircuitBreaker(3, 30_000);
export const oauthBreaker = new CircuitBreaker(3, 30_000);
export const firestoreBreaker = new CircuitBreaker(3, 30_000);
export const emailBreaker = new CircuitBreaker(3, 30_000);
