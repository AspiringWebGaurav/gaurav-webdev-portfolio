"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  Info,
  Loader2,
  Lock,
  Mail,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import { AboutGnModal } from "@/components/gn/ui/about-gn-modal";
import { CooldownRing } from "@/components/gn/ui/cooldown-ring";
import { CosmicPoster } from "@/components/gn/ui/cosmic-poster";
import { GlassLoader } from "@/components/gn/ui/glass-loader";
import {
  GooeyOtpField,
  type GooeyOtpPhase,
} from "@/components/gn/ui/gooey-otp";
import {
  evaluateAdaptiveTier,
  subscribeNetworkChange,
  type AdaptiveLoomQuality,
} from "@/lib/gn/adaptive-engine";
import { fetchWithTimeout } from "@/lib/gn/resilience";

const TemporalLoom = dynamic(() => import("@/components/gn/ui/temporal-loom"), {
  ssr: false,
});

const LOGIN_HANDOFF_KEY = "gn_login_handoff";
const LOGOUT_HANDOFF_KEY = "gn_logout_handoff";
const GATE_LOCK_KEY = "gn_gate_lockout_v1";
const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

type AuthStep = "idle" | "gate" | "otp" | "locked" | "preparing";

const BASE_LOCKOUT_MS = 10 * 60 * 1000;

function readStoredLockout(): { lockedUntil: number; totalMs: number } {
  try {
    const raw = window.localStorage.getItem(GATE_LOCK_KEY);
    if (!raw) return { lockedUntil: 0, totalMs: BASE_LOCKOUT_MS };
    const parsed = JSON.parse(raw) as { lockedUntil?: number; totalMs?: number };
    if (typeof parsed?.lockedUntil === "number" && parsed.lockedUntil > Date.now()) {
      const totalMs =
        typeof parsed.totalMs === "number" && parsed.totalMs > 0
          ? parsed.totalMs
          : Math.max(BASE_LOCKOUT_MS, parsed.lockedUntil - Date.now());
      return { lockedUntil: parsed.lockedUntil, totalMs };
    }
    window.localStorage.removeItem(GATE_LOCK_KEY);
  } catch {
    // Ignore storage restrictions
  }
  return { lockedUntil: 0, totalMs: BASE_LOCKOUT_MS };
}

function saveStoredLockout(lockedUntil: number, strikes: number, totalMs: number) {
  try {
    window.localStorage.setItem(
      GATE_LOCK_KEY,
      JSON.stringify({ lockedUntil, strikes, totalMs }),
    );
    document.documentElement.dataset.gnGateLocked = "1";
  } catch {
    // Ignore storage restrictions
  }
}

function clearStoredLockout() {
  try {
    window.localStorage.removeItem(GATE_LOCK_KEY);
    delete document.documentElement.dataset.gnGateLocked;
  } catch {
    // Ignore storage restrictions
  }
}

export function OwnerLoginGate({
  initialLockedUntil = 0,
  initialNowMs = 0,
}: {
  initialLockedUntil?: number;
  initialNowMs?: number;
} = {}) {
  const router = useRouter();
  const reduced = useReducedMotion() ?? false;
  const handoffTimers = useRef<number[]>([]);
  const rootRef = useRef<HTMLElement>(null);
  const startsLocked = initialLockedUntil > 0 && initialLockedUntil > initialNowMs;

  // Play soft entrance animation only when arriving directly from Sign out.
  useLayoutEffect(() => {
    try {
      if (window.sessionStorage.getItem(LOGOUT_HANDOFF_KEY) === "1") {
        window.sessionStorage.removeItem(LOGOUT_HANDOFF_KEY);
        const prefersReduced = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;
        if (!prefersReduced && rootRef.current) {
          rootRef.current.classList.add("gn-dashboard-enter");
        }
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const [step, setStep] = useState<AuthStep>(startsLocked ? "locked" : "idle");
  const [gateValue, setGateValue] = useState("");
  const [gatePhase, setGatePhase] = useState<GooeyOtpPhase>("code");
  const [verifiedGatePassword, setVerifiedGatePassword] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [maskedEmail, setMaskedEmail] = useState<string | null>(null);
  const [otpValue, setOtpValue] = useState("");
  const [otpPhase, setOtpPhase] = useState<GooeyOtpPhase>("code");
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(startsLocked ? initialLockedUntil : 0);
  const [lockTotalMs, setLockTotalMs] = useState(
    startsLocked ? Math.max(BASE_LOCKOUT_MS, initialLockedUntil - initialNowMs) : BASE_LOCKOUT_MS,
  );
  const [mountLoom, setMountLoom] = useState(false);
  const [loomQuality, setLoomQuality] = useState<AdaptiveLoomQuality>("medium");
  const [posterAnimated, setPosterAnimated] = useState(!startsLocked);
  const [loomReady, setLoomReady] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);

  // Restore any persisted security lockout on client mount (hydration-safe).
  useEffect(() => {
    const stored = readStoredLockout();
    if (stored.lockedUntil <= Date.now()) return;
    const t = window.setTimeout(() => {
      setLockedUntil(stored.lockedUntil);
      setLockTotalMs(stored.totalMs);
      setStep("locked");
      setMountLoom(false);
      setLoomReady(false);
      setPosterAnimated(false);
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  const handleUnlockRetry = () => {
    clearStoredLockout();
    setLockedUntil(0);
    setErrorMsg(null);
    setStep("idle");
  };

  useEffect(() => {
    const timers = handoffTimers.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  // Zero-request algorithmic network + hardware adaptation:
  // Skips ALL animation and TemporalLoom loading whenever locked.
  useEffect(() => {
    if (step === "locked" || readStoredLockout().lockedUntil > Date.now()) {
      return;
    }

    let cancelled = false;
    let idleId: number | null = null;
    let timerId: number | null = null;

    const clearPending = () => {
      if (idleId !== null && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
        idleId = null;
      }
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
    };

    const applyTier = () => {
      clearPending();
      const decision = evaluateAdaptiveTier();
      setPosterAnimated(decision.posterAnimated);

      if (!decision.shouldLoadLoom) {
        setMountLoom(false);
        setLoomReady(false);
        return;
      }

      setLoomQuality(decision.loomQuality);
      const activate = () => {
        if (!cancelled) setMountLoom(true);
      };

      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(activate, {
          timeout: Math.max(600, decision.idleDelayMs),
        });
      } else {
        timerId = window.setTimeout(activate, decision.idleDelayMs);
      }
    };

    applyTier();
    const unsubscribe = subscribeNetworkChange(applyTier);

    return () => {
      cancelled = true;
      clearPending();
      unsubscribe();
    };
  }, [step]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const handleLoomReady = useCallback(() => {
    setLoomReady(true);
  }, []);

  // Lightweight GPU-only pointer spotlight (CSS custom properties, zero re-renders).
  const handleSpotlightMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === "touch") return;
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty("--my", `${event.clientY - rect.top}px`);
  };

  const openGatePrompt = () => {
    setErrorMsg(null);
    setGateValue("");
    setGatePhase("code");
    setStep("gate");
  };

  const handleSendOtp = async (passwordToUse: string, fromGate = false) => {
    if (!passwordToUse) {
      openGatePrompt();
      return;
    }

    if (fromGate) {
      setGatePhase("verifying");
    } else {
      setSending(true);
    }
    setErrorMsg(null);

    try {
      const res = await fetchWithTimeout(
        "/api/gn/auth/send-otp",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ gatePassword: passwordToUse }),
        },
        8000,
      );
      const json = (await res.json()) as {
        ok?: boolean;
        locked?: boolean;
        lockedUntil?: number;
        retryAfterSec?: number;
        strikes?: number;
        challengeId?: string;
        maskedEmail?: string;
        error?: string;
      };

      if (res.status === 429 && json.locked) {
        const totalMs = BASE_LOCKOUT_MS;
        const until = Date.now() + totalMs;
        saveStoredLockout(until, 1, totalMs);
        setLockedUntil(until);
        setLockTotalMs(totalMs);
        setGateValue("");
        setVerifiedGatePassword("");
        setErrorMsg(null);
        setMountLoom(false);
        setLoomReady(false);
        setPosterAnimated(false);
        setStep("locked");
        return;
      }

      if (!res.ok || !json.ok || !json.challengeId) {
        setErrorMsg(json.error || "Could not send verification code.");
        if (fromGate) {
          setGatePhase("rejected");
          const t = window.setTimeout(() => {
            setGateValue("");
            setGatePhase("code");
          }, 520);
          handoffTimers.current.push(t);
        } else if (res.status === 401) {
          // If server password changed, return cleanly to password gate.
          setVerifiedGatePassword("");
          openGatePrompt();
        }
        return;
      }

      clearStoredLockout();
      setVerifiedGatePassword(passwordToUse);
      setChallengeId(json.challengeId);
      setMaskedEmail(typeof json.maskedEmail === "string" ? json.maskedEmail : null);
      setOtpValue("");
      setOtpPhase("code");
      setCooldown(30);

      if (fromGate) {
        setGatePhase("joining");
        const t = window.setTimeout(() => {
          setGatePhase("done");
          setGateValue("");
          setStep("otp");
        }, reduced ? 240 : 680);
        handoffTimers.current.push(t);
      } else {
        setStep("otp");
      }
    } catch {
      setErrorMsg("Network error. Please try again.");
      if (fromGate) {
        setGatePhase("rejected");
        const t = window.setTimeout(() => setGatePhase("code"), 520);
        handoffTimers.current.push(t);
      }
    } finally {
      if (!fromGate) {
        setSending(false);
      }
    }
  };

  const submitCode = async (code: string) => {
    if (code.length !== 6 || otpPhase === "verifying" || otpPhase === "joining") {
      return;
    }
    setOtpPhase("verifying");
    setErrorMsg(null);

    try {
      const res = await fetchWithTimeout(
        "/api/gn/auth/verify-otp",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ challengeId, code }),
        },
        8000,
      );
      const json = (await res.json()) as { ok?: boolean; error?: string };

      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || "Invalid verification code.");
        setOtpPhase("rejected");
        window.setTimeout(() => {
          setOtpValue("");
          setOtpPhase("code");
        }, 520);
        return;
      }

      // Calm 3-beat post-login choreography (~1.5s here + ~0.45s dashboard fade-in):
      // Beat 1 (0 -> 650ms): Join 6 boxes into green "Verified" bar and let the user read it.
      setOtpPhase("joining");
      const holdMs = reduced ? 280 : 650;
      const prepareMs = reduced ? 260 : 850;

      const t1 = window.setTimeout(() => {
        setOtpPhase("done");
        setStep("preparing");
      }, holdMs);

      // Beat 2 (650ms -> 1500ms): Soft cosmic dissolve into minimal "Preparing workspace…" stage,
      // then trigger zero-flash server refresh so IssueEmailConsole fades in seamlessly.
      const t2 = window.setTimeout(() => {
        try {
          window.sessionStorage.setItem(LOGIN_HANDOFF_KEY, "1");
        } catch {
          // Ignore storage restrictions
        }
        router.refresh();
      }, holdMs + prepareMs);

      handoffTimers.current.push(t1, t2);
    } catch {
      setErrorMsg("Network error. Please try again.");
      setOtpPhase("rejected");
      window.setTimeout(() => setOtpPhase("code"), 520);
    }
  };

  return (
    <main
      ref={rootRef}
      data-theme="dark"
      className="relative flex min-h-dvh w-full flex-col justify-between overflow-x-clip overflow-y-auto bg-[#030308] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[max(1rem,env(safe-area-inset-top))] text-[var(--fg)] sm:px-6 sm:py-5 lg:h-dvh lg:overflow-hidden lg:px-10"
    >
      {/* Layer 0: Instant 0KB pure-CSS cosmic poster (frozen static when locked) */}
      <CosmicPoster
        dimmed={mountLoom && loomReady && step !== "locked"}
        animated={posterAnimated && step !== "locked"}
      />

      {/* Layer 0b: Idle-mounted 3D Temporal Loom on fast 4G/Wi-Fi desktop only (unmounted when locked) */}
      {mountLoom && step !== "locked" ? (
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 z-0 transition-opacity duration-700 ${
            loomReady ? "opacity-100" : "opacity-0"
          }`}
        >
          <TemporalLoom
            quality={loomQuality}
            intro
            onReady={handleLoomReady}
            className="!fixed inset-0 z-0 h-dvh w-full"
          />
        </div>
      ) : null}

      {/* Layer 1: Radial center scrim + top/bottom edge vignettes for crisp legibility at 320px–1920px+ */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1]"
        style={{
          background: [
            "radial-gradient(ellipse 68% 60% at 50% 50%, rgba(3, 3, 8, 0.78) 0%, rgba(3, 3, 8, 0.42) 52%, rgba(3, 3, 8, 0.14) 100%)",
            "linear-gradient(to bottom, rgba(3, 3, 8, 0.74) 0%, rgba(3, 3, 8, 0.24) 16%, transparent 32%)",
            "linear-gradient(to top, rgba(3, 3, 8, 0.78) 0%, rgba(3, 3, 8, 0.28) 16%, transparent 32%)",
          ].join(", "),
        }}
      />

      {/* Top Brand Header (fades softly during preparing stage) */}
      <motion.header
        animate={{ opacity: step === "preparing" ? 0 : 1 }}
        transition={{ duration: reduced ? 0 : 0.3, ease: EASE_OUT_EXPO }}
        className="pointer-events-auto relative z-10 flex w-full shrink-0 items-center justify-between gap-3"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-xs font-semibold text-[#09090b] shadow-sm">
            GN
          </div>
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold tracking-tight text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
              Gaurav Newsletter
            </div>
            <div className="truncate text-[10px] text-zinc-300/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
              console · v0.0.1
            </div>
          </div>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-2.5 py-1 text-[10px] font-medium text-zinc-200 backdrop-blur-md">
          <Lock className="h-3 w-3" />
          <span>Owner only</span>
        </span>
      </motion.header>

      {/* Center Passwordless Layout (open canvas — no card box) */}
      <section className="pointer-events-auto relative z-10 mx-auto my-auto w-full max-w-[420px] py-6">
        <div className="relative">
          <AnimatePresence mode="wait">
            {step === "idle" ? (
              <motion.div
                key="idle"
                data-gn-gate-idle=""
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
              >
                <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-2.5 py-1 text-[10px] uppercase tracking-wider text-zinc-200 backdrop-blur-md">
                  <Mail className="h-3 w-3" />
                  <span>Passwordless OTP</span>
                </div>

                <h1 className="text-[19px] font-semibold leading-tight tracking-tight text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.9)] sm:text-xl">
                  Sign in to GN Console
                </h1>
                <p className="mt-2 max-w-[38ch] text-xs leading-relaxed text-zinc-200/90 drop-shadow-[0_1px_10px_rgba(0,0,0,0.9)]">
                  Single-click verification for the console owner. A 6-digit
                  code will be sent to your locked inbox.
                </p>

                {/* Locked email slot with subtle Aceternity pointer-tracking spotlight */}
                <button
                  type="button"
                  onClick={openGatePrompt}
                  aria-label="Unlock owner login"
                  onPointerMove={handleSpotlightMove}
                  className="group relative mt-5 flex h-11 w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-white/[0.06] px-3.5 backdrop-blur-md transition-colors hover:border-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-px rounded-xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    style={{
                      background:
                        "radial-gradient(180px circle at var(--mx, 50%) var(--my, 50%), rgba(255,255,255,0.18), transparent 70%)",
                    }}
                  />
                  <div className="relative flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#09090b] shadow-sm transition-transform duration-200 group-hover:scale-105">
                    <Lock className="h-3.5 w-3.5" />
                  </div>
                </button>

                {errorMsg ? (
                  <div
                    role="alert"
                    className="mt-3.5 rounded-lg border border-amber-400/40 bg-amber-950/70 px-3 py-2 text-[11px] text-amber-200 backdrop-blur-md"
                  >
                    {errorMsg}
                  </div>
                ) : null}

                <button
                  type="button"
                  onClick={openGatePrompt}
                  className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-white px-4 text-xs font-medium text-[#09090b] shadow-[0_8px_30px_rgba(255,255,255,0.14)] transition-all hover:opacity-92 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#030308] active:scale-[0.99] sm:h-10 sm:min-h-10"
                >
                  <span>Send 6-digit code</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            ) : null}

            {step === "gate" ? (
              <motion.div
                key="gate"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
              >
                <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-2.5 py-1 text-[10px] uppercase tracking-wider text-zinc-200 backdrop-blur-md">
                  <Lock className="h-3 w-3" />
                  <span>Owner Gate</span>
                </div>

                <h1 className="text-[19px] font-semibold leading-tight tracking-tight text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.9)] sm:text-xl">
                  Enter personal password
                </h1>
                <p className="mt-2 max-w-[38ch] text-xs leading-relaxed text-zinc-200/90 drop-shadow-[0_1px_10px_rgba(0,0,0,0.9)]">
                  Verified on the server before any OTP email is dispatched.
                </p>

                <div className="mt-6">
                  <GooeyOtpField
                    length={8}
                    splitAfter={4}
                    masked
                    verifiedLabel="Unlocked"
                    ariaLabel="Enter personal password"
                    value={gateValue}
                    onChange={(next) => {
                      setGateValue(next);
                      if (errorMsg && gatePhase === "code") setErrorMsg(null);
                    }}
                    onComplete={(code) => void handleSendOtp(code, true)}
                    phase={gatePhase}
                    errorMessage={errorMsg}
                  />
                </div>

                <button
                  type="button"
                  disabled={
                    gatePhase === "verifying" ||
                    gatePhase === "joining" ||
                    gateValue.length !== 8
                  }
                  onClick={() => void handleSendOtp(gateValue, true)}
                  className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-white px-4 text-xs font-medium text-[#09090b] shadow-sm transition-all hover:opacity-92 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#030308] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 sm:h-10 sm:min-h-10"
                >
                  {gatePhase === "verifying" ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Checking &amp; sending code…</span>
                    </>
                  ) : gatePhase === "joining" ? (
                    <span>Unlocked</span>
                  ) : (
                    <>
                      <span>Unlock &amp; send code</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>

                <div className="mt-3 flex items-center justify-end text-[11px] text-zinc-300">
                  <button
                    type="button"
                    disabled={gatePhase === "verifying" || gatePhase === "joining"}
                    onClick={() => {
                      setStep("idle");
                      setGateValue("");
                      setErrorMsg(null);
                    }}
                    className="-mx-2 inline-flex min-h-11 items-center rounded-lg px-2 underline decoration-dotted underline-offset-4 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 disabled:opacity-50"
                  >
                    Back
                  </button>
                </div>
              </motion.div>
            ) : null}

            {step === "otp" ? (
              <motion.div
                key="otp"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
              >
                <h1 className="text-[19px] font-semibold leading-tight tracking-tight text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.9)] sm:text-xl">
                  Enter verification code
                </h1>
                <p className="mt-2 max-w-[38ch] text-xs leading-relaxed text-zinc-200/90 drop-shadow-[0_1px_10px_rgba(0,0,0,0.9)]">
                  Enter the 6-digit verification code sent to your inbox.
                </p>

                {maskedEmail ? (
                  <motion.div
                    initial={{ opacity: 0, filter: "blur(6px)" }}
                    animate={{ opacity: 1, filter: "blur(0px)" }}
                    transition={{ duration: 0.35, ease: "easeOut" }}
                    className="mt-4 flex min-w-0 items-center gap-2.5 rounded-xl border border-emerald-400/35 bg-emerald-950/55 px-3.5 py-2 backdrop-blur-md"
                  >
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-black">
                      <Mail className="h-3 w-3" />
                    </div>
                    <span className="min-w-0 truncate text-xs font-medium text-white">
                      {maskedEmail}
                    </span>
                    <span className="ml-auto shrink-0 text-[10px] font-medium text-emerald-400">
                      Sent
                    </span>
                  </motion.div>
                ) : null}

                {/* /otp-ui Gooey Morphing 6-box OTP */}
                <div className="mt-6">
                  <GooeyOtpField
                    value={otpValue}
                    onChange={(next) => {
                      setOtpValue(next);
                      if (errorMsg && otpPhase === "code") setErrorMsg(null);
                    }}
                    onComplete={(code) => void submitCode(code)}
                    phase={otpPhase}
                    errorMessage={errorMsg}
                  />
                </div>

                <button
                  type="button"
                  disabled={
                    otpPhase === "verifying" ||
                    otpPhase === "joining" ||
                    otpValue.length !== 6
                  }
                  onClick={() => void submitCode(otpValue)}
                  className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-white px-4 text-xs font-medium text-[#09090b] shadow-sm transition-all hover:opacity-92 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#030308] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 sm:h-10 sm:min-h-10"
                >
                  {otpPhase === "verifying" ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Verifying...</span>
                    </>
                  ) : otpPhase === "joining" ? (
                    <span>Verified</span>
                  ) : (
                    <span>Verify &amp; Open Console</span>
                  )}
                </button>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-300">
                  <button
                    type="button"
                    disabled={cooldown > 0 || sending}
                    onClick={() => void handleSendOtp(verifiedGatePassword, false)}
                    className="-mx-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 underline decoration-dotted underline-offset-4 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>
                      {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStep("idle");
                      setVerifiedGatePassword("");
                      setErrorMsg(null);
                    }}
                    className="-mx-2 inline-flex min-h-11 items-center rounded-lg px-2 underline decoration-dotted underline-offset-4 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                  >
                    Back
                  </button>
                </div>
              </motion.div>
            ) : null}

            {step === "locked" ? (
              <motion.div
                key="locked"
                initial={
                  startsLocked
                    ? false
                    : { opacity: 0, scale: reduced ? 1 : 0.97 }
                }
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduced ? 0 : 0.28, ease: EASE_OUT_EXPO }}
                role="alert"
                aria-live="polite"
                className="flex flex-col items-center px-2 py-4 text-center sm:py-6"
              >
                <CooldownRing
                  size="lg"
                  hideTime
                  until={lockedUntil}
                  total={lockTotalMs}
                  readyLabel="Try again"
                  onRetry={handleUnlockRetry}
                />

                <div className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-red-400/25 bg-red-950/45 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-red-200">
                  <ShieldAlert className="h-3 w-3" />
                  <span>Security lockout</span>
                </div>

                <h1 className="mt-3 text-[19px] font-semibold leading-tight tracking-tight text-white sm:text-xl">
                  Rate limited for security
                </h1>
                <p className="mt-2 max-w-[34ch] text-xs leading-relaxed text-zinc-400">
                  Too many failed password attempts. Please try again after some
                  time.
                </p>
              </motion.div>
            ) : null}

            {step === "preparing" ? (
              <motion.div
                key="preparing"
                initial={{ opacity: 0, scale: reduced ? 1 : 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: reduced ? 0 : 0.36, ease: EASE_OUT_EXPO }}
                role="status"
                aria-live="polite"
                className="flex flex-col items-center py-8 text-center"
              >
                <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white text-sm font-semibold text-[#09090b] shadow-[0_0_40px_rgba(255,255,255,0.22)]">
                  GN
                </div>

                <p className="mt-5 text-sm font-medium tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
                  Preparing workspace…
                </p>

                {/* Ultra-thin GPU-composited progress sweep */}
                <div className="mt-4 h-[2px] w-44 overflow-hidden rounded-full bg-white/15 backdrop-blur-sm">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: reduced ? 0.2 : 0.82, ease: EASE_OUT_EXPO }}
                    className="h-full w-full origin-left rounded-full bg-gradient-to-r from-white/70 via-white to-emerald-300"
                  />
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </section>

      {/* Branded Footer Menu (all external anchor links open in a new tab) */}
      <motion.footer
        animate={{ opacity: step === "preparing" ? 0 : 1 }}
        transition={{ duration: reduced ? 0 : 0.3, ease: EASE_OUT_EXPO }}
        className="pointer-events-auto relative z-10 flex w-full shrink-0 flex-col items-start justify-between gap-2 text-[11px] text-zinc-200/90 sm:flex-row sm:items-center sm:gap-4 sm:text-[10px]"
      >
        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-x-1 gap-y-0.5"
        >
          <button
            type="button"
            onClick={() => setAboutOpen(true)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-zinc-100 underline decoration-dotted underline-offset-4 drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:min-h-8"
          >
            <Info className="h-3 w-3 shrink-0" />
            <span>What&apos;s this?</span>
          </button>

          <a
            href="https://gauravpatil.site"
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex min-h-11 items-center gap-0.5 rounded-lg px-2 underline decoration-dotted underline-offset-4 drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:min-h-8"
          >
            <span>Portfolio</span>
            <ArrowUpRight className="h-2.5 w-2.5 opacity-60 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100" />
          </a>

          <a
            href="/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center rounded-lg px-2 underline decoration-dotted underline-offset-4 drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:min-h-8"
          >
            Terms
          </a>

          <a
            href="/privacy"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center rounded-lg px-2 underline decoration-dotted underline-offset-4 drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:min-h-8"
          >
            Privacy
          </a>
        </nav>

        <a
          href="https://gauravpatil.site"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-[10px] text-zinc-400 drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:min-h-8"
        >
          <span>Built by</span>
          <span className="font-medium text-zinc-200">Gaurav Patil</span>
        </a>
      </motion.footer>

      <AboutGnModal open={aboutOpen} onClose={() => setAboutOpen(false)} />

      {/* Full-viewport soft dark-to-theme scrim dissolve during Beat 2 */}
      <AnimatePresence>
        {step === "preparing" ? (
          <motion.div
            key="handoff-dissolve"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.45, ease: EASE_OUT_EXPO }}
            className="pointer-events-none fixed inset-0 z-[5] bg-[#07070c]/80 backdrop-blur-xl"
          />
        ) : null}
      </AnimatePresence>

      <GlassLoader open={sending} label="Sending code..." />
    </main>
  );
}
