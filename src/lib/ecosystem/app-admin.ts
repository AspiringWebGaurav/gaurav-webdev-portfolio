import {
  DOWNEX_ADMIN_COOKIE_NAME,
  SEND2ME_ADMIN_COOKIE_NAME,
} from "@/lib/admin/constants";
import {
  type DownexMachine,
  sortMachinesByInstallOrder,
} from "@/lib/downex/machines";

export type EcosystemAppKey = "downex" | "send2me";

export interface EcosystemAppConfig {
  key: EcosystemAppKey;
  slug: string;
  brandSlug: string;
  displayName: string;
  appTitle: string;
  panelName: string;
  cookieName: string;
  rtdbBase: string;
  portalHost: string;
  localHost: string;
  brandLogo: string;
  tagPrefix: string;
  challengePrefix: string;
  otpSecretFallback: string;
  hwidPattern: RegExp;
}

export const ECOSYSTEM_APPS: Record<EcosystemAppKey, EcosystemAppConfig> = {
  downex: {
    key: "downex",
    slug: "downex",
    brandSlug: "downex",
    displayName: "Downex",
    appTitle: "Downex Admin",
    panelName: "Downex Admin Panel",
    cookieName: DOWNEX_ADMIN_COOKIE_NAME,
    rtdbBase: "ecosystem/apps/downex",
    portalHost: "downex.apps.gauravpatil.site",
    localHost: "downex.localhost:3000",
    brandLogo: "/brand/downex-logo.png",
    tagPrefix: "downex_admin",
    challengePrefix: "dwnx_ch_",
    otpSecretFallback: "downex_admin_otp_secret_key_2026",
    hwidPattern: /^DWNX-[A-F0-9]{4}(?:-[A-F0-9]{4}){3}$/,
  },
  send2me: {
    key: "send2me",
    slug: "send2me",
    brandSlug: "send2me",
    displayName: "Send2Me",
    appTitle: "Send2Me Admin",
    panelName: "Send2Me Admin Panel",
    cookieName: SEND2ME_ADMIN_COOKIE_NAME,
    rtdbBase: "ecosystem/apps/send2me",
    portalHost: "s2m.apps.gauravpatil.site",
    localHost: "s2m.localhost:3000",
    brandLogo: "/brand/send2me-logo.png",
    tagPrefix: "send2me_admin",
    challengePrefix: "s2m_ch_",
    otpSecretFallback: "send2me_admin_otp_secret_key_2026",
    hwidPattern: /^(?:S2M-)?(?:[A-F0-9]{16}|[A-F0-9]{4}(?:-[A-F0-9]{4}){3})$/,
  },
};

export function normalizeAppHwid(raw?: string | null): string {
  return typeof raw === "string" ? raw.trim().toUpperCase() : "";
}

export function isValidAppHwid(
  app: EcosystemAppKey,
  raw?: string | null
): boolean {
  const normalized = normalizeAppHwid(raw);
  return ECOSYSTEM_APPS[app].hwidPattern.test(normalized);
}

export function normalizeAppMachinesMap(
  app: EcosystemAppKey,
  rawMap: Record<string, Record<string, unknown>> | null | undefined
): DownexMachine[] {
  if (!rawMap || typeof rawMap !== "object") return [];

  const byHwid = new Map<string, DownexMachine>();

  for (const [key, rawVal] of Object.entries(rawMap)) {
    if (!rawVal || typeof rawVal !== "object") continue;

    const val = rawVal as Record<string, unknown>;
    const candidateHwid =
      typeof val.hwid === "string" && val.hwid.trim()
        ? normalizeAppHwid(val.hwid)
        : normalizeAppHwid(key);

    if (!isValidAppHwid(app, candidateHwid)) continue;

    const lastSeen = Number(val.last_seen || 0);
    const existing = byHwid.get(candidateHwid);
    if (existing && existing.last_seen > lastSeen) continue;

    const firstSeenRaw = Number(val.first_seen || 0);

    byHwid.set(candidateHwid, {
      ...(val as Partial<DownexMachine>),
      hwid: candidateHwid,
      version:
        typeof val.version === "string" && val.version.trim()
          ? val.version.trim()
          : "0.0.1",
      os:
        typeof val.os === "string" && val.os.trim()
          ? val.os.trim()
          : "Windows 11 x64",
      last_seen: lastSeen,
      first_seen: firstSeenRaw > 0 ? firstSeenRaw : lastSeen || undefined,
      is_banned: val.is_banned === true,
      is_connected: val.is_connected === true,
    });
  }

  return sortMachinesByInstallOrder(Array.from(byHwid.values()));
}
