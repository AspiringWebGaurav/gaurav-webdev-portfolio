export type RenderTier = "static" | "lite" | "balanced" | "ultra";
export type AdaptiveLoomQuality = "low" | "medium" | "high";

export interface AdaptiveDecision {
  tier: RenderTier;
  shouldLoadLoom: boolean;
  loomQuality: AdaptiveLoomQuality;
  posterAnimated: boolean;
  idleDelayMs: number;
}

interface NetworkInformationLike extends EventTarget {
  effectiveType?: "slow-2g" | "2g" | "3g" | "4g";
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
}

interface NavigatorAdaptive extends Navigator {
  deviceMemory?: number;
  connection?: NetworkInformationLike;
  mozConnection?: NetworkInformationLike;
  webkitConnection?: NetworkInformationLike;
}

const STATIC_DECISION: AdaptiveDecision = {
  tier: "static",
  shouldLoadLoom: false,
  loomQuality: "low",
  posterAnimated: false,
  idleDelayMs: 0,
};

const MOBILE_3D_DECISION: AdaptiveDecision = {
  tier: "lite",
  shouldLoadLoom: true,
  loomQuality: "low",
  posterAnimated: true,
  idleDelayMs: 180,
};

function getConnection(): NetworkInformationLike | undefined {
  if (typeof navigator === "undefined") return undefined;
  const nav = navigator as NavigatorAdaptive;
  return nav.connection ?? nav.mozConnection ?? nav.webkitConnection;
}

/**
 * Zero-request algorithmic network + hardware adaptation engine.
 * - Uses only local browser hints (no speed-test pings, 0 Cloudflare Worker burn).
 * - Hard stops (0KB CSS only): Data Saver, 2G/slow-2g, severe RTT (>=800ms), reduced-motion.
 * - Phones / tablets / 3G / low-end devices: real 3D TemporalLoom at lightweight "low" quality
 *   (900 threads, 96 samples, 0x MSAA, 1.0 maxDpr, 128 cubemap) for smooth mobile beauty.
 * - Capable desktops on 4G/Wi-Fi: "medium" (balanced) or "high" (ultra) 3D quality.
 */
export function evaluateAdaptiveTier(): AdaptiveDecision {
  if (typeof window === "undefined") {
    return MOBILE_3D_DECISION;
  }

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const conn = getConnection();

  // Hard stops: reduced-motion, Data Saver, or 2G / severe latency.
  if (
    prefersReducedMotion ||
    conn?.saveData ||
    conn?.effectiveType === "slow-2g" ||
    conn?.effectiveType === "2g" ||
    (typeof conn?.rtt === "number" && conn.rtt >= 800)
  ) {
    return STATIC_DECISION;
  }

  const nav = navigator as NavigatorAdaptive;
  const isCoarse = window.matchMedia("(pointer: coarse)").matches;
  const isNarrow = window.innerWidth < 768;
  const cores = nav.hardwareConcurrency || 4;
  const memory = typeof nav.deviceMemory === "number" ? nav.deviceMemory : 8;
  const effectiveType = conn?.effectiveType;
  const downlink = typeof conn?.downlink === "number" ? conn.downlink : undefined;
  const rtt = typeof conn?.rtt === "number" ? conn.rtt : undefined;

  // Phones, tablets, 3G, weak downlink, or constrained hardware -> lightweight real 3D TemporalLoom.
  if (
    isCoarse ||
    isNarrow ||
    effectiveType === "3g" ||
    cores < 4 ||
    memory <= 4 ||
    (typeof downlink === "number" && downlink < 2.5) ||
    (typeof rtt === "number" && rtt >= 250)
  ) {
    return MOBILE_3D_DECISION;
  }

  // Compute desktop score (0–100) from network + CPU/RAM headroom.
  let score = 50;
  if (effectiveType === "4g") score += 20;
  if (typeof downlink === "number") {
    if (downlink >= 8) score += 20;
    else if (downlink >= 4) score += 10;
    else score -= 5;
  }
  if (typeof rtt === "number") {
    if (rtt <= 80) score += 15;
    else if (rtt <= 150) score += 5;
    else score -= 10;
  }
  if (cores >= 8) score += 15;
  if (memory >= 8) score += 5;

  if (score >= 85) {
    return {
      tier: "ultra",
      shouldLoadLoom: true,
      loomQuality: "high",
      posterAnimated: true,
      idleDelayMs: 220,
    };
  }

  return {
    tier: "balanced",
    shouldLoadLoom: true,
    loomQuality: "medium",
    posterAnimated: true,
    idleDelayMs: 420,
  };
}

/**
 * Subscribe to live network changes (e.g. Wi-Fi <-> 4G <-> 3G) with zero polling.
 */
export function subscribeNetworkChange(onChange: () => void): () => void {
  const conn = getConnection();
  if (!conn || typeof conn.addEventListener !== "function") {
    return () => {};
  }
  conn.addEventListener("change", onChange);
  return () => {
    conn.removeEventListener("change", onChange);
  };
}
