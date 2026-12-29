"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

export type ScrollMotionMode = "ascend" | "transit";
export type ScrollMotionPhase = "cruising" | "arrived";

export interface AscendProgressDetail {
  active: boolean;
  progress: number;
  mode?: ScrollMotionMode;
  label?: string;
  phase?: ScrollMotionPhase;
  blurPx?: number;
}

export function AscendProgressPill() {
  const [state, setState] = useState<{
    active: boolean;
    progress: number;
    mode: ScrollMotionMode;
    label: string;
    phase: ScrollMotionPhase;
    blurPx: number;
  }>({
    active: false,
    progress: 0,
    mode: "ascend",
    label: "TOP",
    phase: "cruising",
    blurPx: 0,
  });

  useEffect(() => {
    const onProgress = (event: Event) => {
      const custom = event as CustomEvent<AscendProgressDetail>;
      if (!custom.detail) return;
      const mode: ScrollMotionMode = custom.detail.mode ?? "ascend";
      const phase: ScrollMotionPhase = custom.detail.phase ?? "cruising";
      const label = custom.detail.label?.trim() || (mode === "ascend" ? "TOP" : "SECTION");
      const progress = Math.max(0, Math.min(100, Math.round(custom.detail.progress)));
      const blurPx =
        typeof custom.detail.blurPx === "number"
          ? Math.max(0, Math.min(14, custom.detail.blurPx))
          : custom.detail.active && phase === "cruising"
            ? 10
            : 0;

      setState({
        active: Boolean(custom.detail.active),
        progress,
        mode,
        label,
        phase,
        blurPx,
      });
    };

    window.addEventListener("gp:ascend-progress", onProgress);
    return () => window.removeEventListener("gp:ascend-progress", onProgress);
  }, []);

  const isArrived = state.mode === "transit" && state.phase === "arrived";
  const maxRefBlur = Math.max(6, state.blurPx > 9 ? 12 : state.blurPx > 6 ? 9 : 6);
  const blurRatio = Math.max(0, Math.min(1, state.blurPx / maxRefBlur));
  const veilAlpha = (blurRatio * 0.22).toFixed(3);
  const veilFilter =
    state.blurPx > 0.15
      ? `blur(${state.blurPx.toFixed(1)}px) saturate(${(1 + blurRatio * 0.12).toFixed(3)})`
      : "none";

  const statusText =
    state.mode === "ascend"
      ? "ASCENDING"
      : isArrived
        ? "ARRIVED"
        : `TO ${state.label}`;

  const rightText = isArrived ? state.label : `${state.progress}%`;

  return (
    <>
      <AnimatePresence>
        {state.active && state.blurPx > 0.15 ? (
          <motion.div
            key="ascend-blur-veil"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            style={{
              backdropFilter: veilFilter,
              WebkitBackdropFilter: veilFilter,
              backgroundColor: `rgba(20, 20, 20, ${veilAlpha})`,
              willChange: "backdrop-filter, opacity",
            }}
            className="pointer-events-none fixed inset-0 z-40 transform-gpu"
          />
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {state.active ? (
          <motion.div
            key="ascend-progress-pill"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{
              opacity: 0,
              y: 10,
              scale: 0.96,
              transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] },
            }}
            transition={{ type: "spring", stiffness: 360, damping: 30 }}
            style={{
              bottom: "calc(clamp(12px, 2.5vw, 20px) + env(safe-area-inset-bottom, 0px))",
            }}
            className="pointer-events-none fixed left-1/2 z-50 w-auto min-w-[min(196px,calc(100vw-24px))] max-w-[calc(100vw-24px-env(safe-area-inset-left,0px)-env(safe-area-inset-right,0px))] -translate-x-1/2 overflow-hidden rounded-full border border-[#2c2a27] bg-[#1b1b1b]/94 px-3 py-1.5 text-[#ece6d8] shadow-[0_12px_32px_rgba(0,0,0,0.45)] backdrop-blur-md sm:min-w-[244px] sm:px-4 sm:py-2"
          >
            <div className="flex items-center justify-between gap-3 font-mono text-[10px] tracking-[0.04em] sm:gap-4 sm:text-[11px]">
              <span className="inline-flex min-w-0 items-center gap-1.5 whitespace-nowrap text-[#a7a194] sm:gap-2">
                <span
                  className={
                    isArrived
                      ? "inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[#22c55e] shadow-[0_0_8px_rgba(34,197,94,0.65)]"
                      : "inline-block h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-[#ff4d1f]"
                  }
                />
                <span className={isArrived ? "truncate text-[#ece6d8]" : "truncate"}>
                  {statusText}
                </span>
              </span>
              <span className="shrink-0 whitespace-nowrap font-semibold text-[#ece6d8] tabular-nums">
                {rightText}
              </span>
            </div>
            <div className="mt-1 h-0.5 w-full overflow-hidden rounded-full bg-[#2c2a27] sm:mt-1.5">
              <div
                className={
                  isArrived
                    ? "h-full origin-left rounded-full bg-[#22c55e] transition-all duration-200 will-change-transform"
                    : "h-full origin-left rounded-full bg-[#ff4d1f] transition-transform duration-75 will-change-transform"
                }
                style={{
                  transform: `scaleX(${isArrived ? 1 : state.progress / 100}) translateZ(0)`,
                }}
              />
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
