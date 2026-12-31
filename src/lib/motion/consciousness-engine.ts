export const CONSCIOUSNESS_STORAGE_KEY = "gp_consciousness_v1";
export const CONSCIOUSNESS_RESTORED_EVENT = "gp:consciousness-restored";
const CHECKPOINT_VERSION = 1;
const CHECKPOINT_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours per tab session
const PINNED_TRIGGER_IDS = ["projects", "apps"] as const;

export interface PortfolioCheckpoint {
  version: typeof CHECKPOINT_VERSION;
  route: string;
  scrollY: number;
  maxScroll: number;
  ratio: number;
  sectionId: string | null;
  sectionProgress: number;
  pinned: Record<string, number>;
  viewportW: number;
  savedAt: number;
}

export interface ScrollTriggerLike {
  start: number;
  end: number;
  progress: number;
}

export type TriggerLookup = (id: string) => ScrollTriggerLike | undefined;

export function getCurrentRouteKey(): string {
  if (typeof window === "undefined") return "/";
  return `${window.location.pathname}${window.location.search}`;
}

export function getMaxScrollY(): number {
  if (typeof document === "undefined" || typeof window === "undefined") return 0;
  return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
}

function safeSessionGet(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSessionSet(key: string, value: string): void {
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or restricted-mode errors cleanly
  }
}

function safeSessionRemove(key: string): void {
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // Ignore storage errors cleanly
  }
}

function detectActiveSection(scrollY: number): {
  sectionId: string | null;
  sectionProgress: number;
} {
  if (typeof document === "undefined" || typeof window === "undefined") {
    return { sectionId: null, sectionProgress: 0 };
  }

  const sections = document.querySelectorAll<HTMLElement>("[data-8b-section][id]");
  const anchorY = scrollY + window.innerHeight * 0.25;
  let activeId: string | null = null;
  let activeProgress = 0;

  for (let i = 0; i < sections.length; i += 1) {
    const el = sections[i];
    const rect = el.getBoundingClientRect();
    const top = rect.top + scrollY;
    const height = Math.max(1, rect.height);
    const bottom = top + height;

    if (anchorY >= top && anchorY <= bottom) {
      activeId = el.id;
      activeProgress = Math.max(0, Math.min(1, (anchorY - top) / height));
      break;
    }

    if (top <= anchorY) {
      activeId = el.id;
      activeProgress = 1;
    }
  }

  return { sectionId: activeId, sectionProgress: activeProgress };
}

export function readCheckpoint(route?: string): PortfolioCheckpoint | null {
  if (typeof window === "undefined") return null;
  const targetRoute = route ?? getCurrentRouteKey();
  const raw = safeSessionGet(CONSCIOUSNESS_STORAGE_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<PortfolioCheckpoint> | null;
    if (
      !parsed ||
      parsed.version !== CHECKPOINT_VERSION ||
      parsed.route !== targetRoute ||
      typeof parsed.scrollY !== "number" ||
      !Number.isFinite(parsed.scrollY) ||
      typeof parsed.savedAt !== "number"
    ) {
      return null;
    }

    if (Date.now() - parsed.savedAt > CHECKPOINT_TTL_MS) {
      safeSessionRemove(CONSCIOUSNESS_STORAGE_KEY);
      return null;
    }

    if (parsed.scrollY <= 4) {
      return null;
    }

    return {
      version: CHECKPOINT_VERSION,
      route: parsed.route,
      scrollY: Math.max(0, parsed.scrollY),
      maxScroll:
        typeof parsed.maxScroll === "number" && Number.isFinite(parsed.maxScroll)
          ? Math.max(0, parsed.maxScroll)
          : 0,
      ratio:
        typeof parsed.ratio === "number" && Number.isFinite(parsed.ratio)
          ? Math.max(0, Math.min(1, parsed.ratio))
          : 0,
      sectionId: typeof parsed.sectionId === "string" ? parsed.sectionId : null,
      sectionProgress:
        typeof parsed.sectionProgress === "number" && Number.isFinite(parsed.sectionProgress)
          ? Math.max(0, Math.min(1, parsed.sectionProgress))
          : 0,
      pinned:
        parsed.pinned && typeof parsed.pinned === "object" ? parsed.pinned : {},
      viewportW:
        typeof parsed.viewportW === "number" && Number.isFinite(parsed.viewportW)
          ? parsed.viewportW
          : window.innerWidth,
      savedAt: parsed.savedAt,
    };
  } catch {
    safeSessionRemove(CONSCIOUSNESS_STORAGE_KEY);
    return null;
  }
}

export function hasPendingCheckpoint(route?: string): boolean {
  return readCheckpoint(route) !== null;
}

export function saveCheckpoint(getTrigger?: TriggerLookup): PortfolioCheckpoint | null {
  if (typeof window === "undefined") return null;

  const scrollY = Math.max(0, Math.round(window.scrollY));
  const maxScroll = getMaxScrollY();
  const ratio = maxScroll > 0 ? Math.max(0, Math.min(1, scrollY / maxScroll)) : 0;
  const { sectionId, sectionProgress } = detectActiveSection(scrollY);

  const pinned: Record<string, number> = {};
  if (getTrigger) {
    for (let i = 0; i < PINNED_TRIGGER_IDS.length; i += 1) {
      const id = PINNED_TRIGGER_IDS[i];
      const st = getTrigger(id);
      if (st && Number.isFinite(st.progress) && st.end > st.start) {
        pinned[id] = Number(Math.max(0, Math.min(1, st.progress)).toFixed(5));
      }
    }
  }

  const checkpoint: PortfolioCheckpoint = {
    version: CHECKPOINT_VERSION,
    route: getCurrentRouteKey(),
    scrollY,
    maxScroll,
    ratio: Number(ratio.toFixed(6)),
    sectionId,
    sectionProgress: Number(sectionProgress.toFixed(5)),
    pinned,
    viewportW: window.innerWidth,
    savedAt: Date.now(),
  };

  safeSessionSet(CONSCIOUSNESS_STORAGE_KEY, JSON.stringify(checkpoint));
  return checkpoint;
}

export function clearCheckpoint(): void {
  if (typeof window === "undefined") return;
  safeSessionRemove(CONSCIOUSNESS_STORAGE_KEY);
}

/**
 * Algorithmic scroll resolver:
 * 1. If the user was inside a pinned GSAP ScrollTrigger (#apps / #projects), map saved
 *    progress directly onto the live trigger range so horizontal tracks & card deals match
 *    the exact pixel across reloads and layout shifts.
 * 2. If viewport width is unchanged (|Δw| <= 40px), restore exact saved scrollY clamped to
 *    current document height.
 * 3. If viewport width changed (e.g., rotated mobile / resized desktop), restore by section
 *    anchor progress, falling back to full-document scroll ratio.
 */
export function resolveRestoreY(
  checkpoint: PortfolioCheckpoint,
  getTrigger?: TriggerLookup
): number {
  const maxScroll = getMaxScrollY();
  const clamp = (y: number) => Math.max(0, Math.min(maxScroll, Math.round(y)));

  // 1. Pinned ScrollTrigger exact progress restoration (#projects / #apps)
  if (getTrigger && checkpoint.sectionId) {
    const pinnedProgress = checkpoint.pinned[checkpoint.sectionId];
    if (
      typeof pinnedProgress === "number" &&
      pinnedProgress > 0.002 &&
      pinnedProgress < 0.998
    ) {
      const st = getTrigger(checkpoint.sectionId);
      if (st && st.end > st.start) {
        return clamp(st.start + pinnedProgress * (st.end - st.start));
      }
    }
  }

  // 2. When document height or viewport width shifted (|Δ| > 40px), prefer section anchor
  const widthDelta = Math.abs(window.innerWidth - checkpoint.viewportW);
  const heightDelta =
    checkpoint.maxScroll > 0 ? Math.abs(maxScroll - checkpoint.maxScroll) : 0;
  if (heightDelta <= 40 && widthDelta <= 40 && checkpoint.scrollY <= maxScroll + 120) {
    return clamp(checkpoint.scrollY);
  }

  // 3. Section-relative anchor when layout height or width changed
  if (checkpoint.sectionId) {
    const el = document.getElementById(checkpoint.sectionId);
    if (el) {
      const rect = el.getBoundingClientRect();
      const absTop = rect.top + window.scrollY;
      const offsetWithin = Math.max(0, rect.height * checkpoint.sectionProgress);
      const anchorOffset = window.innerHeight * 0.25;
      return clamp(absTop + offsetWithin - anchorOffset);
    }
  }

  // 4. Document ratio fallback
  return clamp(checkpoint.ratio * maxScroll);
}
