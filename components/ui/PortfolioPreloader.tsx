"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/**
 * PortfolioPreloader
 * Fullscreen dynamic concentric dual-ring center loader displayed on initial portfolio load.
 * 
 * Enterprise Lifecycle & Reliability Architecture:
 * 1. Reversible Body Scroll Lock: Prevents background touch/wheel scrolling during preload.
 * 2. Multi-tier Watchdog Fail-Safe: Hard cap timeout ensures the user is NEVER trapped on slow/offline networks.
 * 3. Tab Visibility Handler: Fast-forwards completion if user switches tabs to avoid frozen throttled timers.
 * 4. User Escape Hatch: Tap-to-dismiss and Escape-key support available after minimum threshold.
 * 5. Reduced Motion Compliance: Respects prefers-reduced-motion media query.
 * 6. Leak-Free Timer Garbage Collection: All refs and listeners reliably flushed on unmount.
 */
export function PortfolioPreloader({ disabled = false }: { disabled?: boolean } = {}) {
  const pathname = usePathname();
  const isPathDisabled =
    disabled ||
    Boolean(pathname && (pathname.includes("/uninstalled") || pathname.startsWith("/download") || pathname.startsWith("/downex")));

  // Keep SSR and initial client hydration markup identical across subdomain rewrites;
  // pre-paint [data-portal="download"] CSS hides it instantaneously before mount cleanup.
  const [mounted, setMounted] = useState(!disabled);
  const [isExiting, setIsExiting] = useState(false);
  const [statusText, setStatusText] = useState("Initializing experience...");
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isConstrainedDevice, setIsConstrainedDevice] = useState(false);

  const hasFinishedRef = useRef(false);
  const originalOverflowRef = useRef<string>("");
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const progressValueRef = useRef<number>(0.25);
  const targetProgressRef = useRef<number>(0.25);
  const progressRafRef = useRef<number | null>(null);
  const isConstrainedRef = useRef<boolean>(false);
  const prefersReducedMotionRef = useRef<boolean>(false);

  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const statusTimer1Ref = useRef<NodeJS.Timeout | null>(null);
  const statusTimer2Ref = useRef<NodeJS.Timeout | null>(null);
  const finishTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const unmountTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const watchdogTimerRef = useRef<NodeJS.Timeout | null>(null);

  const restoreScroll = useCallback(() => {
    if (typeof document !== "undefined" && document.body) {
      document.body.style.overflow = originalOverflowRef.current || "";
      document.body.style.touchAction = "";
    }
  }, []);

  const applyProgressTransform = useCallback((value: number) => {
    progressValueRef.current = value;
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${value})`;
    }
  }, []);

  const finishLoading = useCallback(() => {
    if (hasFinishedRef.current) return;
    hasFinishedRef.current = true;

    // Flush any pending incremental timers
    if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    if (progressRafRef.current !== null) {
      cancelAnimationFrame(progressRafRef.current);
      progressRafRef.current = null;
    }
    if (statusTimer1Ref.current) clearTimeout(statusTimer1Ref.current);
    if (statusTimer2Ref.current) clearTimeout(statusTimer2Ref.current);
    if (watchdogTimerRef.current) clearTimeout(watchdogTimerRef.current);

    targetProgressRef.current = 1;
    applyProgressTransform(1);
    setStatusText("Ready");
    restoreScroll();

    const holdMs = prefersReducedMotionRef.current ? 80 : isConstrainedRef.current ? 100 : 180;
    const exitMs = prefersReducedMotionRef.current ? 150 : 300;

    finishTimeoutRef.current = setTimeout(() => {
      setIsExiting(true);
      unmountTimeoutRef.current = setTimeout(() => {
        setMounted(false);
        if (typeof window !== "undefined") {
          (window as Window & { __PORTFOLIO_PRELOADER_DONE__?: boolean }).__PORTFOLIO_PRELOADER_DONE__ = true;
          window.dispatchEvent(new CustomEvent("portfolio-preloader-complete"));
        }
      }, exitMs); // Match CSS exit transition duration
    }, holdMs);
  }, [applyProgressTransform, restoreScroll]);

  useEffect(() => {
    const clientHost = typeof window !== "undefined" ? window.location.hostname.toLowerCase() : "";
    const isClientPortalDisabled =
      isPathDisabled ||
      (typeof window !== "undefined" &&
        (window.location.pathname.includes("/uninstalled") ||
          window.location.pathname.startsWith("/download") ||
          window.location.pathname.startsWith("/downex") ||
          clientHost.startsWith("downex.") ||
          clientHost.includes("downex.")));
    if (isClientPortalDisabled) {
      setMounted(false);
      if (typeof window !== "undefined") {
        (window as Window & { __PORTFOLIO_PRELOADER_DONE__?: boolean }).__PORTFOLIO_PRELOADER_DONE__ = true;
        window.dispatchEvent(new CustomEvent("portfolio-preloader-complete"));
      }
      return;
    }

    const stopProgressRaf = () => {
      if (progressRafRef.current !== null) {
        cancelAnimationFrame(progressRafRef.current);
        progressRafRef.current = null;
      }
    };

    const startProgressRaf = () => {
      if (hasFinishedRef.current || prefersReducedMotionRef.current || progressRafRef.current !== null) return;
      let lastTime = performance.now();
      const stepProgress = (now: number) => {
        if (hasFinishedRef.current || prefersReducedMotionRef.current) {
          progressRafRef.current = null;
          return;
        }
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        const alpha = 1 - Math.pow(1 - 0.18, dt * 60);
        const current = progressValueRef.current;
        const target = targetProgressRef.current;
        const next = current + (target - current) * alpha;
        if (Math.abs(target - next) > 0.001) {
          applyProgressTransform(next);
        } else if (current !== target) {
          applyProgressTransform(target);
        }
        progressRafRef.current = requestAnimationFrame(stepProgress);
      };
      progressRafRef.current = requestAnimationFrame(stepProgress);
    };

    // Check & subscribe to reduced motion preference
    let motionQuery: MediaQueryList | null = null;
    const handleMotionChange = (e: MediaQueryListEvent) => {
      prefersReducedMotionRef.current = e.matches;
      setPrefersReducedMotion(e.matches);
      if (e.matches) {
        stopProgressRaf();
        applyProgressTransform(targetProgressRef.current);
      } else {
        startProgressRaf();
      }
    };
    if (typeof window !== "undefined" && window.matchMedia) {
      motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      prefersReducedMotionRef.current = motionQuery.matches;
      setPrefersReducedMotion(motionQuery.matches);
      if (typeof motionQuery.addEventListener === "function") {
        motionQuery.addEventListener("change", handleMotionChange);
      }
    }

    // Dynamic Device & Hardware Tiering (cores, RAM, Save-Data)
    let constrained = false;
    if (typeof navigator !== "undefined") {
      const nav = navigator as Navigator & {
        deviceMemory?: number;
        connection?: { saveData?: boolean };
      };
      const lowCores = typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency <= 4;
      const lowMemory = typeof nav.deviceMemory === "number" && nav.deviceMemory <= 4;
      const saveData = Boolean(nav.connection?.saveData);
      constrained = lowCores || lowMemory || saveData;
    }
    isConstrainedRef.current = constrained;
    setIsConstrainedDevice(constrained);

    // 1. Reversible Scroll Lock during initial boot
    if (typeof document !== "undefined" && document.body) {
      originalOverflowRef.current = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      document.body.style.touchAction = "none";
    }

    // 2. GPU-composited scaleX progress driven via rAF + DOM ref (zero React re-renders)
    applyProgressTransform(0.25);
    targetProgressRef.current = 0.25;

    progressIntervalRef.current = setInterval(() => {
      const nextTarget = Math.min(0.92, targetProgressRef.current + (Math.random() * 0.14 + 0.08));
      targetProgressRef.current = nextTarget;
      if (prefersReducedMotionRef.current) {
        applyProgressTransform(nextTarget);
      }
    }, constrained ? 90 : 110);

    if (!prefersReducedMotionRef.current) {
      startProgressRaf();
    }

    // 3. Narrative stage transitions
    statusTimer1Ref.current = setTimeout(() => {
      setStatusText("Loading architecture & systems...");
    }, constrained ? 220 : 320);

    statusTimer2Ref.current = setTimeout(() => {
      setStatusText("Preparing interface...");
    }, constrained ? 420 : 600);

    // 4. Document readiness detection
    let readyTimer: NodeJS.Timeout | null = null;
    let handleLoad: (() => void) | null = null;
    if (typeof document !== "undefined" && document.readyState === "complete") {
      readyTimer = setTimeout(finishLoading, constrained ? 350 : 650);
    } else if (typeof window !== "undefined") {
      handleLoad = () => {
        readyTimer = setTimeout(finishLoading, constrained ? 200 : 350);
      };
      window.addEventListener("load", handleLoad, { once: true });
    }

    // 5. Fail-Safe Watchdog: Under NO circumstances can preloader block user longer than 2.0s
    watchdogTimerRef.current = setTimeout(finishLoading, constrained ? 1400 : 2000);

    // 6. Tab Visibility Handler: Fast-forward if user switches away
    const handleVisibilityChange = () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        finishLoading();
      }
    };
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibilityChange);
    }

    // 7. Global error fail-safe: dismiss immediately if runtime hydration fails
    const handleWindowError = () => {
      finishLoading();
    };
    if (typeof window !== "undefined") {
      window.addEventListener("error", handleWindowError, { once: true });
    }

    // 8. Keyboard escape hatch: allow Escape key dismissal
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        finishLoading();
      }
    };
    if (typeof window !== "undefined") {
      window.addEventListener("keydown", handleKeyDown);
    }

    // Comprehensive unmount cleanup
    return () => {
      restoreScroll();
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
      if (progressRafRef.current !== null) {
        cancelAnimationFrame(progressRafRef.current);
        progressRafRef.current = null;
      }
      if (statusTimer1Ref.current) clearTimeout(statusTimer1Ref.current);
      if (statusTimer2Ref.current) clearTimeout(statusTimer2Ref.current);
      if (readyTimer) clearTimeout(readyTimer);
      if (finishTimeoutRef.current) clearTimeout(finishTimeoutRef.current);
      if (unmountTimeoutRef.current) clearTimeout(unmountTimeoutRef.current);
      if (watchdogTimerRef.current) clearTimeout(watchdogTimerRef.current);
      if (motionQuery && typeof motionQuery.removeEventListener === "function") {
        motionQuery.removeEventListener("change", handleMotionChange);
      }
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", handleVisibilityChange);
      }
      if (typeof window !== "undefined") {
        if (handleLoad) window.removeEventListener("load", handleLoad);
        window.removeEventListener("error", handleWindowError);
        window.removeEventListener("keydown", handleKeyDown);
      }
    };
  }, [applyProgressTransform, finishLoading, restoreScroll, isPathDisabled]);

  if (disabled || !mounted) return null;

  const disableAmbientAnimations = prefersReducedMotion || isConstrainedDevice;

  return (
    <div
      id="portfolio-preloader"
      aria-label="Loading portfolio"
      role="status"
      aria-busy={!isExiting}
      onClick={finishLoading}
      style={{ contain: "layout style paint" }}
      className={cn(
        "fixed inset-0 z-[99999] flex flex-col items-center justify-center select-none bg-[#FAFAFA] dark:bg-[#000319] transition-[opacity,transform] duration-300 ease-out cursor-pointer",
        prefersReducedMotion && "duration-150",
        isExiting && (disableAmbientAnimations ? "opacity-0 pointer-events-none" : "opacity-0 pointer-events-none scale-105")
      )}
    >
      <div className="flex flex-col items-center justify-center p-6 max-w-xs text-center">
        {/* Dynamic Concentric Dual-Ring Center Spinner */}
        <div className="relative w-14 h-14 flex items-center justify-center">
          {/* Static Non-Rotating Radial Glow Layer (zero per-frame filter rasterization) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-2 rounded-full bg-[radial-gradient(circle,rgba(124,58,237,0.28)_0%,rgba(124,58,237,0)_70%)] dark:bg-[radial-gradient(circle,rgba(203,172,249,0.28)_0%,rgba(203,172,249,0)_70%)]"
          />

          {/* Outer Track Ring */}
          <div className="absolute inset-0 rounded-full border-2 border-slate-200/90 dark:border-white/10" />

          {/* Outer High-Speed Primary Arc */}
          <svg
            className={cn(
              "absolute inset-0 w-full h-full text-[#7C3AED] dark:text-[#CBACF9]",
              prefersReducedMotion ? "opacity-75" : "animate-spin will-change-transform"
            )}
            viewBox="0 0 56 56"
            fill="none"
            style={{
              animationDuration: prefersReducedMotion ? undefined : "0.95s",
            }}
          >
            <circle
              cx="28"
              cy="28"
              r="24"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="36 115"
            />
          </svg>

          {/* Inner Counter-Rotating Precision Arc */}
          <svg
            className={cn(
              "w-8 h-8 text-slate-800 dark:text-purple",
              prefersReducedMotion ? "opacity-60" : "will-change-transform"
            )}
            viewBox="0 0 32 32"
            fill="none"
            style={{
              animation: prefersReducedMotion ? undefined : "spin 1.5s linear infinite reverse",
            }}
          >
            <circle
              cx="16"
              cy="16"
              r="12"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="18 57"
            />
          </svg>

          {/* Center Pulsing Micro-Core */}
          <div
            className={cn(
              "absolute w-2 h-2 rounded-full bg-[#7C3AED] dark:bg-[#CBACF9] shadow-[0_0_8px_rgba(124,58,237,0.8)]",
              !disableAmbientAnimations && "animate-pulse"
            )}
          />
        </div>

        {/* Dynamic Status Typography & Micro-Progress */}
        <div className="mt-5 flex flex-col items-center space-y-2.5">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold tracking-[0.25em] text-slate-800 dark:text-slate-200 uppercase">
              Gaurav Patil
            </span>
            <span className="relative flex h-2 w-2">
              {!disableAmbientAnimations && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              )}
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
          </div>

          {/* Glowing Micro Progress Bar (GPU-composited scaleX) */}
          <div className="w-32 h-1 bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden relative">
            <div
              ref={progressBarRef}
              className="w-full h-full origin-left bg-gradient-to-r from-[#7C3AED] via-purple-400 to-cyan-400 rounded-full shadow-[0_0_8px_rgba(124,58,237,0.5)] will-change-transform"
              style={{ transform: "scaleX(0.25)" }}
            />
          </div>

          <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tracking-wide transition-opacity duration-200">
            {statusText}
          </p>
        </div>
      </div>
    </div>
  );
}
