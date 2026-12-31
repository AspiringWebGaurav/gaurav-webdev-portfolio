"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import {
  CONSCIOUSNESS_RESTORED_EVENT,
  hasPendingCheckpoint,
} from "@/lib/motion/consciousness-engine";

const SHUTTER_EASE = [0.25, 0.1, 0.25, 1] as const;
const SPINNER_HOLD_MS = 1200;
const SHUTTER_DURATION_S = 0.8;
const SLOW_HINT_DELAY_MS = 4000;
const SLOW_NET_HINT_DELAY_MS = 2000;
const SKIP_PILL_DELAY_MS = 12000;

interface NetworkInformationLike {
  effectiveType?: string;
  rtt?: number;
  saveData?: boolean;
}

function isSlowNetwork(): boolean {
  if (typeof navigator === "undefined") return false;
  const conn = (navigator as Navigator & { connection?: NetworkInformationLike })
    .connection;
  if (!conn) return false;
  if (conn.saveData) return true;
  if (
    conn.effectiveType === "slow-2g" ||
    conn.effectiveType === "2g" ||
    conn.effectiveType === "3g"
  ) {
    return true;
  }
  if (typeof conn.rtt === "number" && conn.rtt > 400) return true;
  return false;
}

// 12-point polygon forming 3 equal vertical strips (0%-33.33%, 33.33%-66.66%, 66.66%-100%)
// with a 0.01% overlap while loading so there are zero subpixel seam lines.
const CLIP_LOADING =
  "polygon(0% 0%, 0% 100%, 33.34% 100%, 33.34% 0%, 33.33% 0%, 33.33% 100%, 66.67% 100%, 66.67% 0%, 66.66% 0%, 66.66% 100%, 100% 100%, 100% 0%)";

// Each vertical strip collapses horizontally toward its right edge simultaneously.
const CLIP_REVEALED =
  "polygon(33.34% 0%, 33.34% 100%, 33.34% 100%, 33.34% 0%, 66.67% 0%, 66.67% 100%, 66.67% 100%, 66.67% 0%, 100% 0%, 100% 100%, 100% 100%, 100% 0%)";

function waitForCriticalImages(): Promise<void> {
  if (typeof document === "undefined") return Promise.resolve();
  const criticalImgs = [
    ...document.querySelectorAll<HTMLImageElement>(
      'img[fetchpriority="high"], img[loading="eager"]'
    ),
  ];
  const pending = criticalImgs.filter(
    (img) => !img.complete
  );
  if (!pending.length) return Promise.resolve();
  return Promise.all(
    pending.map(
      (img) =>
        new Promise<void>((resolve) => {
          const done = () => {
            img.removeEventListener("load", done);
            img.removeEventListener("error", done);
            resolve();
          };
          img.addEventListener("load", done, { once: true });
          img.addEventListener("error", done, { once: true });
        })
    )
  ).then(() => undefined);
}

export function PortfolioLoader() {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith("/admin") ?? false;
  const prefersReducedMotion = useReducedMotion();
  const [phase, setPhase] = useState<"loading" | "revealing" | "done">("loading");
  const [hintText, setHintText] = useState<string | null>(null);
  const [showSkip, setShowSkip] = useState(false);
  const revealDispatchedRef = useRef(false);

  const triggerReveal = useCallback(() => {
    if (revealDispatchedRef.current) return;
    revealDispatchedRef.current = true;
    window.dispatchEvent(new CustomEvent("gp:loader-reveal"));
    setPhase((prev) => (prev === "loading" ? "revealing" : prev));
  }, []);

  useEffect(() => {
    if (isAdminRoute || prefersReducedMotion) {
      window.dispatchEvent(new CustomEvent("gp:loader-reveal"));
      return;
    }

    let cancelled = false;
    let holdTimer: number | null = null;
    let loadScheduled = false;

    // Fast shutter bypass when restoring a saved same-tab checkpoint:
    // reveal right at the restored scroll position with zero 1.2s delay or top-of-page flash.
    if (hasPendingCheckpoint()) {
      const onRestored = () => {
        if (!cancelled) triggerReveal();
      };
      const restoreFallback = window.setTimeout(onRestored, 1200);
      window.addEventListener(CONSCIOUSNESS_RESTORED_EVENT, onRestored, { once: true });
      return () => {
        cancelled = true;
        window.clearTimeout(restoreFallback);
        window.removeEventListener(CONSCIOUSNESS_RESTORED_EVENT, onRestored);
      };
    }

    const slow = isSlowNetwork();
    const hintDelay = slow ? SLOW_NET_HINT_DELAY_MS : SLOW_HINT_DELAY_MS;
    const hintTimer = window.setTimeout(() => {
      if (cancelled || revealDispatchedRef.current) return;
      setHintText(
        slow
          ? "Slow connection detected — still loading"
          : "Still loading assets..."
      );
    }, hintDelay);

    const skipTimer = window.setTimeout(() => {
      if (cancelled || revealDispatchedRef.current) return;
      setShowSkip(true);
    }, SKIP_PILL_DELAY_MS);

    const scheduleHoldAfterReady = async () => {
      if (cancelled || loadScheduled) return;
      loadScheduled = true;

      // Wait dynamically for fonts + critical eager/hero images so slow networks never flash half-loaded UI
      await Promise.all([
        document.fonts?.ready ? document.fonts.ready.then(() => undefined) : Promise.resolve(),
        waitForCriticalImages(),
      ]);
      if (cancelled || revealDispatchedRef.current) return;

      const navEntry = performance.getEntriesByType("navigation")[0] as
        | PerformanceNavigationTiming
        | undefined;
      const elapsedSinceLoad =
        navEntry && navEntry.loadEventEnd > 0
          ? Math.max(0, performance.now() - navEntry.loadEventEnd)
          : 0;
      const remainingHoldMs = Math.max(0, SPINNER_HOLD_MS - elapsedSinceLoad);

      holdTimer = window.setTimeout(() => {
        if (!cancelled) triggerReveal();
      }, remainingHoldMs);
    };

    const onWindowLoad = () => {
      void scheduleHoldAfterReady();
    };

    if (document.readyState === "complete") {
      void scheduleHoldAfterReady();
    } else {
      window.addEventListener("load", onWindowLoad, { once: true });
    }

    return () => {
      cancelled = true;
      window.removeEventListener("load", onWindowLoad);
      window.clearTimeout(hintTimer);
      window.clearTimeout(skipTimer);
      if (holdTimer !== null) window.clearTimeout(holdTimer);
    };
  }, [isAdminRoute, prefersReducedMotion, triggerReveal]);

  if (isAdminRoute || prefersReducedMotion || phase === "done") return null;

  const isRevealing = phase === "revealing";

  return (
    <div
      aria-hidden={isRevealing ? true : undefined}
      data-portfolio-loader={phase}
      className={`${isRevealing ? "pointer-events-none" : "pointer-events-auto"} fixed inset-0 z-[100] overflow-hidden`}
    >
      <motion.div
        initial={{ clipPath: CLIP_LOADING }}
        animate={{ clipPath: isRevealing ? CLIP_REVEALED : CLIP_LOADING }}
        transition={{ duration: SHUTTER_DURATION_S, ease: SHUTTER_EASE }}
        onAnimationComplete={() => {
          if (isRevealing) {
            setPhase("done");
          }
        }}
        className="absolute inset-0 flex flex-col items-center justify-center bg-[#121210] will-change-[clip-path]"
      >
        {/* Centered 42px ring spinner (0.6s linear) clipped cleanly by the middle shutter strip */}
        <span className="h-[42px] w-[42px] animate-[spin_0.6s_linear_infinite] rounded-full border-[3px] border-[#ff4d1f] border-b-transparent" />

        {hintText && !isRevealing ? (
          <p
            role="status"
            aria-live="polite"
            className="mt-5 max-w-[260px] px-4 text-center font-mono text-[11px] uppercase tracking-[0.06em] text-[#a7a194]"
          >
            {hintText}
          </p>
        ) : null}

        {showSkip && !isRevealing ? (
          <button
            type="button"
            onClick={triggerReveal}
            className="mt-4 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full border border-[#ff4d1f]/50 bg-[#1c1b18] px-5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#ece6d8] transition-colors touch-manipulation active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff4d1f] [@media(hover:hover)]:hover:border-[#ff4d1f] [@media(hover:hover)]:hover:text-[#ff4d1f]"
          >
            Continue anyway
          </button>
        ) : null}
      </motion.div>
    </div>
  );
}
