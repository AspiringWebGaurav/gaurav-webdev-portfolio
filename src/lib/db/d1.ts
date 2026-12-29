/**
 * Safe Cloudflare D1 database binding accessor for Next.js App Router on
 * OpenNext Cloudflare Workers. Returns `null` cleanly during `next dev`,
 * `next build`, or whenever the `DB` binding is absent so public routes
 * never crash.
 */

export interface D1RunMeta {
  changes?: number;
  last_row_id?: number;
}

export interface D1Result<T = Record<string, unknown>> {
  results?: T[];
  success?: boolean;
  meta?: D1RunMeta;
}

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<D1Result>;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<D1Result[]>;
}

interface CloudflareEnvLike {
  DB?: D1DatabaseLike;
}

export async function getD1Database(): Promise<D1DatabaseLike | null> {
  try {
    const mod = await import("@opennextjs/cloudflare");
    if (typeof mod.getCloudflareContext !== "function") return null;
    const ctx = await mod.getCloudflareContext({ async: true });
    const env = (ctx?.env ?? null) as CloudflareEnvLike | null;
    const db = env?.DB;
    if (db && typeof db.prepare === "function") {
      return db;
    }
    return null;
  } catch {
    return null;
  }
}

export async function isD1Available(): Promise<boolean> {
  const db = await getD1Database();
  if (!db) return false;
  try {
    await db.prepare("SELECT 1 AS ok").first<{ ok: number }>();
    return true;
  } catch {
    return false;
  }
}
