"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export type GooeyOtpPhase = "code" | "verifying" | "rejected" | "joining" | "done";

export interface GooeyOtpFieldProps {
  value: string;
  onChange: (next: string) => void;
  onComplete: (code: string) => void;
  phase: GooeyOtpPhase;
  disabled?: boolean;
  errorMessage?: string | null;
  length?: number;
  /** Masks entered digits as crisp solid dots (for personal password gate). */
  masked?: boolean;
  /** Custom label shown inside the joined green bar on success. */
  verifiedLabel?: string;
  /** Accessible label for the underlying input. */
  ariaLabel?: string;
  /** Extra visual divider index (e.g. 4 displays a wider split between box 4 and 5). */
  splitAfter?: number;
}

const FIELD = 56;
const RADIUS = 10;
const DOT = 8;
const GOO = 4;
const SWEEP = 85;
const SUCCESS = "#10b981";
const DESTRUCTIVE = "#ef4444";
const EASE = [0.22, 1, 0.36, 1] as const;

const OTP_KEYFRAMES = `
@keyframes gn-otp-caret { 0%, 55% { opacity: 1 } 56%, 100% { opacity: 0 } }
@keyframes gn-otp-wave { 0%, 60%, 100% { opacity: 1 } 30% { opacity: 0.3 } }
@keyframes gn-otp-cue { 0%, 100% { opacity: 0.3 } 50% { opacity: 0.75 } }
`;

/**
 * Exact `/otp-ui` gooey morphing box field matching `SplitOtpOnlyField`
 * from `gaurav-webdev-portfolio/src/components/ui/split-field.tsx`.
 * Supports both 6-digit OTP mode and 8-digit masked personal password gate mode.
 */
export function GooeyOtpField({
  value,
  onChange,
  onComplete,
  phase,
  disabled = false,
  errorMessage = null,
  length = 6,
  masked = false,
  verifiedLabel = "Verified",
  ariaLabel,
  splitAfter,
}: GooeyOtpFieldProps) {
  const n = Math.max(3, Math.min(8, Math.round(length)));
  const reactId = useId().replace(/:/g, "");
  const filterId = `gn-split-goo-${reactId}`;
  const reduced = useReducedMotion() ?? false;

  const trackRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [width, setWidth] = useState(340);
  const [focused, setFocused] = useState(false);
  const [splitOpen, setSplitOpen] = useState(reduced);

  const accepted = phase === "joining" || phase === "done";
  const isRejected = phase === "rejected";
  const isVerifying = phase === "verifying";
  const isLocked = disabled || isVerifying || accepted;
  const split = splitOpen && !accepted;

  // Measure exact track width responsively across 320px -> 1920px+
  useLayoutEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const measure = () => {
      if (el.offsetWidth > 0) setWidth(el.offsetWidth);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Trigger dramatic fused-bar -> N-box gooey split right on mount
  useEffect(() => {
    if (reduced) return;
    const t = window.setTimeout(() => setSplitOpen(true), 60);
    return () => window.clearTimeout(t);
  }, [reduced]);

  // Keep input focused when ready
  useEffect(() => {
    if ((phase === "code" || phase === "rejected") && !disabled) {
      const t = window.setTimeout(() => {
        inputRef.current?.focus({ preventScroll: true });
      }, 60);
      return () => window.clearTimeout(t);
    }
  }, [phase, disabled]);

  // Responsive box & gap geometry (scales smoothly from 320px 8-box down to 420px 6-box)
  const hasGroupSplit = typeof splitAfter === "number" && splitAfter > 0 && splitAfter < n;
  const gap = width / n < 38 ? 4 : width / n < 44 ? 6 : 10;
  const gooBlur = gap <= 4 ? 1.5 : gap <= 6 ? 2.6 : GOO;
  const extraSplitGap = hasGroupSplit ? (width < 340 ? 8 : 12) : 0;
  const totalGaps = (n - 1) * gap + extraSplitGap;
  const boxWidth = Math.max(28, Math.floor((width - totalGaps) / n));
  const usedWidth = n * boxWidth + totalGaps;
  const inset = Math.max(0, Math.floor((width - usedWidth) / 2));

  const edge = (j: number) => Math.round((j * width) / n);
  const boxLeft = (j: number) =>
    inset + j * (boxWidth + gap) + (hasGroupSplit && j >= splitAfter ? extraSplitGap : 0);
  const digitSize = Math.max(15, Math.min(28, Math.round(boxWidth * 0.58)));

  const reach = (j: number) => (edge(j) / Math.max(1, width)) * ((n * SWEEP) / 1000);
  const close = (j: number) => Math.max(0, Math.min(j, n - j) - 1) * 0.055;

  const side = (seam: number) =>
    reduced
      ? { duration: 0 }
      : split
        ? { type: "spring" as const, stiffness: 430, damping: 23, mass: 0.8, delay: reach(seam) }
        : accepted
          ? { type: "spring" as const, stiffness: 360, damping: 30, delay: close(seam) }
          : { duration: 0 };
  const boxMove = (j: number) => ({ left: side(j), right: side(j + 1) });

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (isLocked) return;
    const cleaned = event.target.value.replace(/\D/g, "").slice(0, n);
    onChange(cleaned);
    if (cleaned.length === n) {
      onComplete(cleaned);
    }
  };

  // Portfolio-matched dark cosmic colors (single unified rim + translucent well)
  const ringColor = accepted
    ? SUCCESS
    : isRejected
      ? DESTRUCTIVE
      : "rgba(255, 255, 255, 0.28)";

  const wellColor = accepted
    ? "rgba(16, 185, 129, 0.16)"
    : isRejected
      ? "rgba(239, 68, 68, 0.14)"
      : "rgba(12, 12, 18, 0.78)";

  const accentRing = "rgba(255, 255, 255, 0.85)";
  const accentHalo = "rgba(255, 255, 255, 0.18)";

  const dividerCenterX = hasGroupSplit
    ? boxLeft(splitAfter - 1) + boxWidth + (gap + extraSplitGap) / 2
    : 0;

  return (
    <div className="w-full">
      <style>{OTP_KEYFRAMES}</style>

      {/* Shake wrapper on reject */}
      <motion.div
        ref={trackRef}
        animate={
          isRejected && !reduced
            ? { x: [0, -7, 6, -4, 3, 0] }
            : { x: 0 }
        }
        transition={{ duration: 0.34, ease: "easeOut" }}
        className="relative w-full select-none"
        style={{ height: FIELD }}
        onClick={() => inputRef.current?.focus({ preventScroll: true })}
      >
        {/* Exact SplitOtpOnlyField single-pass SVG filter: uniform 1.5px liquid rim + crisp well */}
        <svg aria-hidden="true" className="pointer-events-none absolute size-0">
          <filter
            id={filterId}
            x="-10%"
            y="-45%"
            width="120%"
            height="190%"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur in="SourceAlpha" stdDeviation={gooBlur} result="soft" />
            <feColorMatrix
              in="soft"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 22 -10"
              result="shape"
            />
            <feMorphology in="shape" operator="erode" radius="1.5" result="inside" />
            <feComposite in="shape" in2="inside" operator="out" result="edge" />
            <feFlood
              style={{ floodColor: ringColor, transition: "flood-color 240ms ease-out" }}
              result="rim-color"
            />
            <feComposite in="rim-color" in2="edge" operator="in" result="rim" />
            <feFlood
              style={{ floodColor: wellColor, transition: "flood-color 240ms ease-out" }}
              result="well-color"
            />
            <feComposite in="well-color" in2="inside" operator="in" result="well" />
            <feMerge>
              <feMergeNode in="well" />
              <feMergeNode in="rim" />
            </feMerge>
          </filter>
        </svg>

        {/* Gooey fused / split silhouettes */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            filter: `url(#${filterId})${accepted ? " drop-shadow(0 0 18px rgba(16, 185, 129, 0.42))" : ""}`,
            transition: "filter 300ms ease-out",
          }}
        >
          {Array.from({ length: n }, (_, j) => {
            const lap = RADIUS + 2;
            const fusedLeft = edge(j) - (j > 0 ? lap : 0);
            const fusedRight = edge(j + 1) + (j < n - 1 ? lap : 0);
            return (
              <motion.span
                key={j}
                className="absolute inset-y-0 bg-white"
                style={{ borderRadius: RADIUS }}
                initial={false}
                animate={{
                  left: split ? boxLeft(j) : fusedLeft,
                  right: width - (split ? boxLeft(j) + boxWidth : fusedRight),
                }}
                transition={boxMove(j)}
              />
            );
          })}
        </div>

        {/* Subtle dot divider for grouped personal password (e.g. •••• . ••••) */}
        {hasGroupSplit && split ? (
          <motion.span
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 0.55, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, delay: 0.18 }}
            style={{
              left: dividerCenterX - 2,
              top: "50%",
              marginTop: -2,
            }}
            className="pointer-events-none absolute h-1 w-1 rounded-full bg-white"
          />
        ) : null}

        {/* Green pass sweep on accepted */}
        {accepted && !reduced ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
            style={{ borderRadius: RADIUS + 2 }}
          >
            <motion.span
              className="absolute inset-y-0 left-0 w-2/5 mix-blend-plus-lighter"
              style={{
                background:
                  "linear-gradient(90deg, transparent, rgba(16, 185, 129, 0.30), transparent)",
              }}
              initial={{ x: -width * 0.4 }}
              animate={{ x: width }}
              transition={{ duration: 0.75, delay: 0.3, ease: [0.4, 0, 0.2, 1] }}
            />
          </div>
        ) : null}

        {/* N-box focus rings, dots, caret, and crisp digits */}
        {Array.from({ length: n }, (_, j) => {
          const digit = value[j];
          const here = j === Math.min(value.length, n - 1);
          const active = phase === "code" && focused && !disabled && here;
          const cue = phase === "code" && !focused && !disabled && here;
          const waiting = split && !digit && !active;

          return (
            <motion.div
              key={j}
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0"
              initial={false}
              animate={{
                left: split ? boxLeft(j) : edge(j),
                right: width - (split ? boxLeft(j) + boxWidth : edge(j + 1)),
              }}
              transition={boxMove(j)}
            >
              {/* Active focus ring */}
              <span
                className="absolute inset-0"
                style={{
                  borderRadius: RADIUS + 2,
                  opacity: active ? 1 : 0,
                  transition: active ? "opacity 160ms ease-out" : "none",
                  boxShadow: `inset 0 0 0 1.5px ${accentRing}, 0 0 0 4px ${accentHalo}`,
                }}
              />

              {/* Subtle pulse cue when unfocused */}
              {cue ? (
                <span
                  className="absolute inset-0"
                  style={{
                    borderRadius: RADIUS + 2,
                    boxShadow: `inset 0 0 0 1.5px ${accentRing}`,
                    opacity: 0.55,
                    animation: reduced ? undefined : "gn-otp-cue 1.6s ease-in-out infinite",
                  }}
                />
              ) : null}

              {/* Waiting dot placeholder */}
              <span
                className="absolute left-1/2 top-1/2 rounded-full"
                style={{
                  width: DOT,
                  height: DOT,
                  margin: -DOT / 2,
                  opacity: waiting ? 1 : 0,
                  transform: "scale(0.65)",
                  transition: reduced
                    ? "none"
                    : `background-color 500ms ease-out, transform 500ms ease-out, opacity ${waiting ? "160ms ease-out 160ms" : "0ms"}`,
                  backgroundColor: "rgba(255, 255, 255, 0.25)",
                }}
              />

              {/* Blinking caret */}
              {active && !digit ? (
                <span
                  className="absolute left-1/2 top-1/2 -ml-px -mt-3.5 h-7 w-0.5 rounded-full bg-white"
                  style={{
                    animation: reduced ? undefined : "gn-otp-caret 1.1s step-end infinite",
                  }}
                />
              ) : null}

              {/* Entered digit (or crisp masked dot) with spring pop-in & wave while verifying */}
              <AnimatePresence initial={false} custom={accepted}>
                {digit && split ? (
                  <motion.span
                    key={`${masked ? "dot" : digit}-${j}`}
                    custom={accepted}
                    className={`absolute inset-0 grid place-items-center font-mono font-bold leading-none tabular-nums transition-colors duration-200 ${
                      isRejected ? "text-red-400" : "text-white"
                    }`}
                    style={{ fontSize: digitSize }}
                    variants={{
                      from: {
                        opacity: 0,
                        y: reduced ? 0 : 12,
                        scale: reduced ? 1 : 0.7,
                        filter: reduced ? "blur(0px)" : "blur(4px)",
                      },
                      shown: {
                        opacity: 1,
                        y: 0,
                        scale: 1,
                        filter: "blur(0px)",
                      },
                      gone: (join: boolean) =>
                        join && !reduced
                          ? {
                              x: width / 2 - (boxLeft(j) + boxWidth / 2),
                              opacity: 0,
                              scale: 0.3,
                              filter: "blur(3px)",
                              transition: {
                                duration: 0.3,
                                delay: Math.min(j, n - 1 - j) * 0.03,
                                ease: [0.5, 0, 0.75, 0.3],
                              },
                            }
                          : {
                              opacity: 0,
                              scale: reduced ? 1 : 0.6,
                              transition: { duration: reduced ? 0 : 0.16 },
                            },
                    }}
                    initial="from"
                    animate="shown"
                    exit="gone"
                    transition={
                      reduced
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 520, damping: 26 }
                    }
                  >
                    <span
                      style={
                        isVerifying && !reduced
                          ? {
                              animation: `gn-otp-wave 0.9s ease-in-out ${j * 0.08}s infinite`,
                            }
                          : undefined
                      }
                    >
                      {masked ? (
                        <span
                          className={`block h-2.5 w-2.5 rounded-full ${
                            isRejected ? "bg-red-400" : "bg-white"
                          }`}
                        />
                      ) : (
                        digit
                      )}
                    </span>
                  </motion.span>
                ) : null}
              </AnimatePresence>
            </motion.div>
          );
        })}

        {/* Green checkmark draw-in */}
        {accepted ? (
          <motion.div
            aria-hidden="true"
            role="status"
            className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 text-sm font-semibold sm:text-base"
            style={{ color: SUCCESS }}
            initial={{ opacity: 0, scale: reduced ? 1 : 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={reduced ? { duration: 0 } : { duration: 0.26, delay: 0.24, ease: EASE }}
          >
            <svg viewBox="0 0 16 16" className="size-[20px] sm:size-[22px]" fill="none">
              <motion.path
                d="M3.2 8.4l3.1 3.1 6.5-7"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: reduced ? 1 : 0 }}
                animate={{ pathLength: 1 }}
                transition={{
                  duration: reduced ? 0 : 0.34,
                  delay: reduced ? 0 : 0.28,
                  ease: [0.3, 0, 0.1, 1],
                }}
              />
            </svg>
            <span>{verifiedLabel}</span>
          </motion.div>
        ) : null}

        {/* Single native invisible input for paste & mobile autofill */}
        <input
          id={`${reactId}-input`}
          name={masked ? "gate-password" : "otp-code"}
          ref={inputRef}
          type={masked ? "password" : "text"}
          inputMode="numeric"
          autoComplete={masked ? "off" : "one-time-code"}
          pattern="[0-9]*"
          maxLength={masked ? n + 4 : n}
          value={value}
          disabled={isLocked}
          onChange={handleChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          aria-label={ariaLabel ?? `Enter ${n}-digit verification code`}
          className="absolute inset-0 z-10 h-full w-full cursor-text bg-transparent text-transparent caret-transparent focus:outline-none"
        />
      </motion.div>

      {/* Accessible high-contrast error notice */}
      {errorMessage ? (
        <p
          role="alert"
          className="mt-3 rounded-lg border border-red-400/40 bg-red-950/60 px-3 py-2 text-[11px] font-medium text-red-200 backdrop-blur-md"
        >
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
