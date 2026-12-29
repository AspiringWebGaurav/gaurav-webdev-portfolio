export const BASE_VERSION = "0.0.1";
export const OTA_SLUG = process.env.NEXT_PUBLIC_OTA_SLUG?.trim() || "beta-portfolio";
export const STATIC_MANIFEST_URL = process.env.NEXT_PUBLIC_OTA_MANIFEST_URL?.trim() || "";
export const DEFAULT_MANIFEST_URL = `https://gphost.eu.cc/api/v1/releases/${OTA_SLUG}/latest`;

export const STORAGE_KEYS = {
  version: `gp_${OTA_SLUG}_version`,
  quarantine: "gp_quarantined_versions",
  probation: "gp_ota_probation",
  htmlCache: "gp_ota_html_cache",
} as const;

export const LIMITS = {
  maxManifestBytes: 2 * 1024 * 1024,
  maxOtaBytes: 256 * 1024 * 1024,
  manifestTimeoutMs: 12000,
  downloadTimeoutMs: 120000,
  stallTimeoutMs: 20000,
  visibilityCooldownMs: 30 * 1000,
  reloadHoldMs: 1600,
  reloadFallbackMs: 6000,
  checkWatchdogMs: 150000,
  autoFailureBackoffMs: 120000,
  probationMs: 15000,
  bootCheckDelayMs: 2500,
} as const;

export const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export class OtaError extends Error {
  stage: string;
  label: string;

  constructor(stage: string, label: string, message?: string) {
    super(message || label);
    this.stage = stage;
    this.label = label;
  }
}

export function isAllowedUrl(rawUrl: string): boolean {
  try {
    const u = new URL(String(rawUrl || "").trim());
    if (u.protocol === "https:") {
      const h = u.hostname.toLowerCase();
      return (
        h === "gphost.eu.cc" ||
        h === "r2.cloudflarestorage.com" ||
        h.endsWith(".r2.cloudflarestorage.com") ||
        h.endsWith(".r2.dev")
      );
    }
    if (u.protocol === "http:") {
      const h = u.hostname.toLowerCase();
      return h === "127.0.0.1" || h === "localhost";
    }
    return false;
  } catch {
    return false;
  }
}

export function hasOtaEndpointConfig(otaConfigured: boolean): boolean {
  if (otaConfigured) return true;
  if (STATIC_MANIFEST_URL.length > 0 && isAllowedUrl(STATIC_MANIFEST_URL)) return true;
  if (typeof window !== "undefined") {
    try {
      const override = new URLSearchParams(window.location.search).get("manifest");
      if (override && isAllowedUrl(override)) return true;
    } catch {}
  }
  return false;
}

export function resolveManifestUrl(): string {
  if (typeof window !== "undefined") {
    try {
      const override = new URLSearchParams(window.location.search).get("manifest");
      if (override && isAllowedUrl(override)) return override;
    } catch {}
  }
  if (STATIC_MANIFEST_URL && isAllowedUrl(STATIC_MANIFEST_URL)) return STATIC_MANIFEST_URL;
  return DEFAULT_MANIFEST_URL;
}

export function parseVersionParts(ver: string): [number, number, number] | null {
  const m = String(ver || "").trim().replace(/^v/i, "").match(/^(\d+)\.(\d+)\.(\d+)$/);
  if (!m) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

export function isNewerVersion(remote: string, current: string): boolean {
  const r = parseVersionParts(remote);
  const c = parseVersionParts(current);
  if (!r || !c) return false;
  if (r[0] !== c[0]) return r[0] > c[0];
  if (r[1] !== c[1]) return r[1] > c[1];
  return r[2] > c[2];
}

export function getQuarantinedVersions(): string[] {
  try {
    const list = JSON.parse(window.localStorage.getItem(STORAGE_KEYS.quarantine) || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function quarantineVersion(ver: string): void {
  if (!ver || ver === BASE_VERSION) return;
  const list = getQuarantinedVersions().filter((v) => v !== ver);
  list.push(ver);
  if (list.length > 50) list.splice(0, list.length - 50);
  window.localStorage.setItem(STORAGE_KEYS.quarantine, JSON.stringify(list));
}

export function markProbationHealthy(version?: string): void {
  try {
    const cur = JSON.parse(window.localStorage.getItem(STORAGE_KEYS.probation) || "null");
    if (cur && (!version || cur.version === version)) {
      cur.is_healthy = true;
      cur.boot_attempts = 0;
      window.localStorage.setItem(STORAGE_KEYS.probation, JSON.stringify(cur));
    }
  } catch {}
}

export function initProbationGuard(): { rolledBack: boolean; probationVersion: string | null } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.probation);
    if (!raw) return { rolledBack: false, probationVersion: null };
    const p = JSON.parse(raw);
    if (p && !p.is_healthy) {
      const attempts = Number(p.boot_attempts || 0) + 1;
      if (attempts >= 2) {
        quarantineVersion(p.version);
        window.localStorage.removeItem(STORAGE_KEYS.htmlCache);
        window.localStorage.removeItem(STORAGE_KEYS.probation);
        window.localStorage.setItem(STORAGE_KEYS.version, BASE_VERSION);
        return { rolledBack: true, probationVersion: null };
      }
      p.boot_attempts = attempts;
      window.localStorage.setItem(STORAGE_KEYS.probation, JSON.stringify(p));
      return { rolledBack: false, probationVersion: String(p.version || "") || null };
    }
  } catch {
    window.localStorage.removeItem(STORAGE_KEYS.probation);
  }
  return { rolledBack: false, probationVersion: null };
}

const IDB_NAME = "gp_ota_store";
const IDB_STORE = "state";

interface IdbMirrorRecord {
  version: string;
  html: string;
}

function openOtaIdb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === "undefined") return resolve(null);
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveIdbMirror(version: string, html: string): Promise<void> {
  const db = await openOtaIdb();
  if (!db) return;
  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put({ version, html }, "ota_commit");
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    });
  } catch {} finally {
    db.close();
  }
}

export async function readIdbMirror(): Promise<IdbMirrorRecord | null> {
  const db = await openOtaIdb();
  if (!db) return null;
  try {
    return await new Promise<IdbMirrorRecord | null>((resolve) => {
      const tx = db.transaction(IDB_STORE, "readonly");
      const req = tx.objectStore(IDB_STORE).get("ota_commit");
      req.onsuccess = () => resolve((req.result as IdbMirrorRecord) || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  } finally {
    db.close();
  }
}

export async function clearIdbMirror(): Promise<void> {
  const db = await openOtaIdb();
  if (!db) return;
  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).delete("ota_commit");
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    });
  } catch {} finally {
    db.close();
  }
}

export async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function unpackPayload(buffer: ArrayBuffer): Promise<ArrayBuffer> {
  const bytes = new Uint8Array(buffer);
  if (bytes.length === 0) throw new OtaError("corrupt", "CORRUPT", "Empty payload");

  const magic = String.fromCharCode(...bytes.subarray(0, 8));
  if (magic !== "GP__OTA1") return buffer;
  if (bytes.length <= 60) throw new OtaError("corrupt", "CORRUPT", "Truncated GP__OTA1 container");

  try {
    const keySeed = new TextEncoder().encode(`${OTA_SLUG}-ota-payload-v1`);
    const rawKey = await crypto.subtle.digest("SHA-256", keySeed);
    const cryptoKey = await crypto.subtle.importKey("raw", rawKey, { name: "AES-GCM" }, false, ["decrypt"]);
    const iv = bytes.subarray(32, 44);
    const tag = bytes.subarray(44, 60);
    const ciphertext = bytes.subarray(60);
    const combined = new Uint8Array(ciphertext.length + tag.length);
    combined.set(ciphertext, 0);
    combined.set(tag, ciphertext.length);
    return await crypto.subtle.decrypt({ name: "AES-GCM", iv }, cryptoKey, combined);
  } catch {
    throw new OtaError("corrupt", "CORRUPT", "GP__OTA1 decryption failed");
  }
}
