"use client";

import * as React from "react";
import { Lock, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CooldownRingProps
  extends Omit<React.ComponentProps<"button">, "children" | "onClick"> {
  /** When the wait ends, as a timestamp in ms (Date.now() based). */
  until: number;
  /** The wait's full length in ms, so the ring knows what full is. */
  total: number;
  /** Called when the person presses it after the wait. */
  onRetry: () => void;
  /** Label once ready. Default "Try again". */
  readyLabel?: string;
  /** Compact inline pill ("sm") or hero full-page ring ("lg"). */
  size?: "sm" | "lg";
  /** Hide numeric time/duration and show a calm Lock icon inside the ring. */
  hideTime?: boolean;
}

const REDUCED = "(prefers-reduced-motion: reduce)";

function subscribeReduced(cb: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mq = window.matchMedia(REDUCED);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

const readReduced = () =>
  typeof window !== "undefined" &&
  !!window.matchMedia &&
  window.matchMedia(REDUCED).matches;

function useReducedMotion(): boolean {
  return React.useSyncExternalStore(subscribeReduced, readReduced, () => false);
}

function formatRingClock(remainingMs: number, large: boolean): string {
  const secs = Math.max(0, Math.ceil(remainingMs / 1000));
  const days = Math.floor(secs / 86400);
  const hours = Math.floor((secs % 86400) / 3600);
  const mins = Math.floor((secs % 3600) / 60);
  const remSecs = secs % 60;
  const pad = (v: number) => String(v).padStart(2, "0");

  if (days > 0) return large ? `${days}d ${pad(hours)}h` : `${days}d`;
  if (hours > 0) return large ? `${hours}h ${pad(mins)}m` : `${hours}h`;
  if (mins > 0) return `${pad(mins)}:${pad(remSecs)}`;
  return String(remSecs);
}

/**
 * Timestamp-driven SVG cooldown ring (adapted from @aadixc0de / chatcn).
 * Drains smoothly via requestAnimationFrame against `until` (zero polling,
 * accurate after returning from background tabs), then closes and expands
 * into a clickable retry pill at zero.
 */
export function CooldownRing({
  until,
  total,
  onRetry,
  readyLabel = "Try again",
  size = "sm",
  hideTime = false,
  className,
  ...props
}: CooldownRingProps) {
  const reduced = useReducedMotion();
  const arcRef = React.useRef<SVGCircleElement>(null);
  const [left, setLeft] = React.useState(() => Math.max(0, until - Date.now()));
  const ready = left <= 0;

  const isLarge = size === "lg";
  const viewBox = isLarge ? 120 : 28;
  const center = viewBox / 2;
  const radius = isLarge ? 52 : 11;
  const strokeWidth = isLarge ? 3 : 2;
  const circumference = 2 * Math.PI * radius;

  React.useEffect(() => {
    let frame = 0;
    let shown = -1;
    const safeTotal = Math.max(1, total);

    const tick = () => {
      const remaining = Math.max(0, until - Date.now());
      const progress = Math.min(1, Math.max(0, 1 - remaining / safeTotal));
      arcRef.current?.setAttribute(
        "stroke-dashoffset",
        String(circumference * progress),
      );
      const secs = Math.ceil(remaining / 1000);
      if (secs !== shown) {
        shown = secs;
        setLeft(remaining);
      }
      if (remaining > 0 && !reduced) {
        frame = requestAnimationFrame(tick);
      } else if (remaining > 0) {
        const timeout = window.setTimeout(tick, 1000);
        return () => window.clearTimeout(timeout);
      } else {
        setLeft(0);
      }
    };

    const stopFallback = tick();
    return () => {
      cancelAnimationFrame(frame);
      if (typeof stopFallback === "function") stopFallback();
    };
  }, [until, total, circumference, reduced]);

  const secs = Math.max(0, Math.ceil(left / 1000));
  const clock = formatRingClock(left, isLarge);

  if (isLarge) {
    return (
      <button
        type="button"
        data-slot="cooldown-ring"
        data-ready={ready ? "" : undefined}
        aria-disabled={!ready || undefined}
        aria-label={
          ready
            ? readyLabel
            : hideTime
              ? "Locked. Please try again after some time."
              : `Locked. Try again in ${secs} seconds`
        }
        onClick={() => ready && onRetry()}
        className={cn(
          "group relative inline-flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#030308]",
          "transition-[background-color,color,padding,transform,border-color,width,height] duration-300 ease-out",
          ready
            ? "min-h-11 cursor-pointer bg-white px-5 text-xs font-medium text-[#09090b] shadow-[0_8px_30px_rgba(255,255,255,0.16)] hover:opacity-92 active:scale-[0.98]"
            : "h-[124px] w-[124px] cursor-default border border-white/10 bg-white/[0.04] backdrop-blur-md sm:h-[136px] sm:w-[136px]",
          className,
        )}
        {...props}
      >
        {!ready ? (
          <>
            <svg
              aria-hidden="true"
              viewBox={`0 0 ${viewBox} ${viewBox}`}
              className="absolute inset-0 h-full w-full -rotate-90"
              fill="none"
            >
              <circle
                cx={center}
                cy={center}
                r={radius}
                strokeWidth={strokeWidth}
                className="stroke-white/12"
              />
              <circle
                ref={arcRef}
                cx={center}
                cy={center}
                r={radius}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={0}
                className="stroke-red-300 transition-[stroke,opacity] duration-300"
              />
            </svg>
            <div className="relative flex flex-col items-center justify-center px-3">
              {hideTime ? (
                <>
                  <Lock className="h-5 w-5 text-red-200/90" aria-hidden="true" />
                  <span className="mt-2 text-[9px] font-medium uppercase tracking-[0.14em] text-zinc-400">
                    Locked
                  </span>
                </>
              ) : (
                <>
                  <span className="text-[9px] font-medium uppercase tracking-[0.14em] text-zinc-400">
                    Locked
                  </span>
                  <span
                    aria-hidden="true"
                    className="mt-0.5 font-mono text-xl font-semibold tracking-tight text-white tabular-nums sm:text-2xl"
                  >
                    {clock}
                  </span>
                </>
              )}
            </div>
          </>
        ) : (
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{readyLabel}</span>
          </span>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      data-slot="cooldown-ring"
      data-ready={ready ? "" : undefined}
      aria-disabled={!ready || undefined}
      aria-label={ready ? readyLabel : `Try again in ${secs} seconds`}
      onClick={() => ready && onRetry()}
      className={cn(
        "relative inline-flex h-11 items-center rounded-full ps-1.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 sm:h-9",
        "transition-[background-color,color,padding] duration-300 ease-out",
        ready
          ? "cursor-pointer bg-white pe-3.5 text-[#09090b] hover:opacity-92 active:scale-[0.97]"
          : "cursor-default pe-1.5 text-zinc-300",
        className,
      )}
      {...props}
    >
      <span className="relative grid size-7 shrink-0 place-items-center">
        <svg
          aria-hidden="true"
          viewBox="0 0 28 28"
          className="absolute inset-0 -rotate-90"
          fill="none"
        >
          <circle
            cx="14"
            cy="14"
            r={radius}
            strokeWidth={strokeWidth}
            className={ready ? "stroke-transparent" : "stroke-white/15"}
          />
          <circle
            ref={arcRef}
            cx="14"
            cy="14"
            r={radius}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={0}
            className={cn(
              "transition-[stroke,opacity] duration-300",
              ready ? "stroke-transparent" : "stroke-white",
            )}
          />
        </svg>
        <span
          className={cn(
            "text-[10px] tabular-nums transition-[opacity,transform] duration-200",
            ready ? "scale-75 opacity-0" : "opacity-100",
          )}
          aria-hidden="true"
        >
          {clock}
        </span>
        <RotateCcw
          aria-hidden="true"
          className={cn(
            "absolute size-3.5 transition-[opacity,transform] duration-500 motion-reduce:transition-opacity",
            ready ? "rotate-0 opacity-100" : "-rotate-180 opacity-0",
          )}
        />
      </span>
      <span
        className={cn(
          "grid transition-[grid-template-columns,opacity] duration-300 ease-out",
          ready ? "grid-cols-[1fr] opacity-100" : "grid-cols-[0fr] opacity-0",
          reduced && "transition-none",
        )}
      >
        <span className="overflow-hidden">
          <span className="block whitespace-nowrap ps-1.5">{readyLabel}</span>
        </span>
      </span>
    </button>
  );
}

export default CooldownRing;
