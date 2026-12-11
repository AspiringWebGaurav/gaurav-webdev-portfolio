"use client";

import React, { useEffect, useState, useRef, useCallback, Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";

function ProgressBarInternal() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [progress, setProgress] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const activeUrlRef = useRef<string>("");
  const fallbackTimerRef = useRef<NodeJS.Timeout | null>(null);
  const hideTimerRef = useRef<NodeJS.Timeout | null>(null);
  const resetTimerRef = useRef<NodeJS.Timeout | null>(null);
  const startRaf1Ref = useRef<number | null>(null);
  const startRaf2Ref = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(motionQuery.matches);
    const handleChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    if (typeof motionQuery.addEventListener === "function") {
      motionQuery.addEventListener("change", handleChange);
      return () => motionQuery.removeEventListener("change", handleChange);
    }
  }, []);

  const clearAllTimers = useCallback(() => {
    if (fallbackTimerRef.current) {
      clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
    if (startRaf1Ref.current !== null) {
      cancelAnimationFrame(startRaf1Ref.current);
      startRaf1Ref.current = null;
    }
    if (startRaf2Ref.current !== null) {
      cancelAnimationFrame(startRaf2Ref.current);
      startRaf2Ref.current = null;
    }
  }, []);

  const startProgress = useCallback(() => {
    clearAllTimers();
    setIsFinishing(false);
    setIsVisible(true);
    setProgress(0);

    // Double-rAF ensures initial scaleX(0) paint commits before transitioning to 0.75
    startRaf1Ref.current = requestAnimationFrame(() => {
      startRaf1Ref.current = null;
      startRaf2Ref.current = requestAnimationFrame(() => {
        startRaf2Ref.current = null;
        setProgress(75);
      });
    });

    // If route takes longer, gently ease towards 92%
    fallbackTimerRef.current = setTimeout(() => {
      setProgress(92);
    }, 1200);
  }, [clearAllTimers]);

  const completeProgress = useCallback(() => {
    clearAllTimers();
    setIsFinishing(true);
    setProgress(100);

    hideTimerRef.current = setTimeout(() => {
      setIsVisible(false);
      resetTimerRef.current = setTimeout(() => {
        setProgress(0);
        setIsFinishing(false);
      }, 250);
    }, 250);
  }, [clearAllTimers]);

  // Trigger completion on route changes
  useEffect(() => {
    const currentUrl = `${pathname}${searchParams ? `?${searchParams.toString()}` : ""}`;
    if (activeUrlRef.current && activeUrlRef.current !== currentUrl) {
      completeProgress();
    }
    activeUrlRef.current = currentUrl;
  }, [pathname, searchParams, completeProgress]);

  // Intercept internal navigation clicks
  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined" || !document) return;

    const handleLinkClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement).closest("a");
      if (!target) return;

      const href = target.getAttribute("href");
      if (!href) return;

      if (
        href.startsWith("http") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        href.startsWith("#") ||
        target.getAttribute("target") === "_blank" ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }

      const currentPath = window.location.pathname;
      const targetPath = href.split("?")[0].split("#")[0];

      if (targetPath && targetPath !== currentPath) {
        startProgress();
      }
    };

    document.addEventListener("click", handleLinkClick, { capture: true });
    return () => {
      document.removeEventListener("click", handleLinkClick, { capture: true });
      clearAllTimers();
    };
  }, [startProgress, clearAllTimers]);

  if (!isVisible && progress === 0) return null;

  // Single fluid GPU-composited scaleX transition curve
  const transitionStyle = prefersReducedMotion
    ? "transform 100ms linear, opacity 150ms ease-out"
    : isFinishing
    ? "transform 250ms cubic-bezier(0.4, 0, 0.2, 1), opacity 250ms ease-out"
    : progress <= 75
    ? "transform 1200ms cubic-bezier(0.16, 1, 0.3, 1), opacity 200ms ease-in"
    : "transform 3000ms cubic-bezier(0.25, 1, 0.5, 1), opacity 200ms ease-in";

  const scaleValue = Math.max(0, Math.min(1, progress / 100));

  return (
    <div
      className="fixed top-0 left-0 right-0 z-[99999] pointer-events-none overflow-hidden"
      style={{
        opacity: isVisible ? 1 : 0,
        transition: prefersReducedMotion ? "opacity 150ms ease-out" : "opacity 250ms ease-out",
        contain: "layout style paint",
      }}
      aria-hidden="true"
    >
      {/* Ambient Purple Glow Halo */}
      <div
        className="absolute top-0 left-0 w-full h-[8px] sm:h-[10px] origin-left bg-[#CBACF9]/30 blur-[5px] rounded-r-full pointer-events-none will-change-transform"
        style={{
          transform: `scaleX(${scaleValue})`,
          transition: transitionStyle,
        }}
      />

      {/* Main Clean Signature Portfolio Purple Beam */}
      <div
        className="w-full h-[3.5px] sm:h-[4px] origin-left bg-gradient-to-r from-[#A855F7] via-[#CBACF9] to-[#F3E8FF] rounded-r-full pointer-events-none will-change-transform"
        style={{
          transform: `scaleX(${scaleValue})`,
          transition: transitionStyle,
          boxShadow:
            "0 0 16px #CBACF9, 0 0 8px #CBACF9, 0 0 28px rgba(203, 172, 249, 0.85)",
        }}
      />
    </div>
  );
}

export const RouteProgressBar = () => {
  return (
    <Suspense fallback={null}>
      <ProgressBarInternal />
    </Suspense>
  );
};
