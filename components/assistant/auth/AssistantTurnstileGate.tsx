"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion } from "motion/react";
import {
  IoShieldCheckmark,
  IoClose,
  IoRefresh,
  IoMailOutline,
  IoArrowBack,
  IoWarningOutline,
} from "react-icons/io5";
import { CgSpinner } from "react-icons/cg";
import { useTheme } from "@/lib/theme";
import { getTurnstileSiteKey } from "@/lib/security/turnstile-client";
import { SplitEmailOtpField } from "@/components/ui/split-field";

interface DragCoordinates {
  x: number;
  y: number;
}

export type TurnstileGateStatus = "LOADING" | "READY" | "VERIFYING" | "SUCCESS" | "ERROR" | "TIMEOUT";
export type TurnstileGateSubView = "TURNSTILE" | "FALLBACK_EMAIL" | "FALLBACK_OTP";

interface AssistantTurnstileGateProps {
  isOpen: boolean;
  onClose: () => void;
  onVerified: () => void;
  positionMode?: "fixed" | "draggable";
  customPosition?: DragCoordinates | null;
  forcedStatus?: TurnstileGateStatus;
  forcedErrorMessage?: string;
  forcedSubView?: TurnstileGateSubView;
  forcedFailureCount?: number;
}

const PRODUCTION_SITE_KEY =
  process.env.NEXT_PUBLIC_ASSISTANT_TURNSTILE_SITE_KEY ||
  process.env.NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY ||
  "0x4AAAAAAGC9IJm9wk-xm7O2";

const getActiveSiteKey = (): string => {
  return getTurnstileSiteKey(
    process.env.NEXT_PUBLIC_ASSISTANT_TURNSTILE_SITE_KEY || PRODUCTION_SITE_KEY
  );
};

const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

export const AssistantTurnstileGate: React.FC<AssistantTurnstileGateProps> = ({
  isOpen,
  onClose,
  onVerified,
  positionMode = "fixed",
  customPosition,
  forcedStatus,
  forcedErrorMessage,
  forcedSubView,
  forcedFailureCount,
}) => {
  const { resolvedTheme } = useTheme();
  const [themeMounted, setThemeMounted] = useState(false);
  useEffect(() => {
    setThemeMounted(true);
  }, []);
  const isDark = themeMounted ? resolvedTheme === "dark" : true;

  const [status, setStatus] = useState<TurnstileGateStatus>(
    typeof window !== "undefined" && window.turnstile ? "READY" : "LOADING"
  );
  const [subView, setSubView] = useState<TurnstileGateSubView>("TURNSTILE");
  const [failureCount, setFailureCount] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Fallback OTP State
  const [fallbackEmail, setFallbackEmail] = useState("");
  const [fallbackChallengeId, setFallbackChallengeId] = useState("");
  const [fallbackError, setFallbackError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(60);

  const activeStatus = forcedStatus || status;
  const activeSubView = forcedSubView || subView;
  const activeFailureCount = forcedFailureCount !== undefined ? forcedFailureCount : failureCount;
  const activeErrorMessage = forcedErrorMessage || errorMessage;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const scriptLoadedRef = useRef(false);
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;
  const onVerifiedRef = useRef(onVerified);
  onVerifiedRef.current = onVerified;
  const prevIsOpenRef = useRef(false);

  // 1. Cleanup Widget instance & kill background loop
  const cleanupWidget = useCallback(() => {
    if (typeof window !== "undefined" && window.turnstile && widgetIdRef.current) {
      try {
        window.turnstile.remove(widgetIdRef.current);
      } catch {}
      widgetIdRef.current = null;
    }
    if (containerRef.current) {
      containerRef.current.innerHTML = "";
    }
  }, []);

  // 2. Render Turnstile Widget (Dark theme matching portfolio)
  const renderWidget = useCallback(() => {
    if (!containerRef.current || typeof window === "undefined" || !window.turnstile) return;
    if (widgetIdRef.current) return;

    try {
      setStatus("READY");
      setErrorMessage(null);

      const siteKeyToUse = getActiveSiteKey();
      const wId = window.turnstile.render(containerRef.current, {
        sitekey: siteKeyToUse,
        theme: isDark ? "dark" : "light",
        size: "normal",
        callback: async (token: string) => {
          setStatus("VERIFYING");

          try {
            const res = await fetch("/api/assistant/auth/verify-turnstile", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ token }),
            });

            const data = await res.json();
            if (res.ok && data.ok) {
              if (typeof window !== "undefined") {
                sessionStorage.setItem("gaurav_assistant_turnstile_verified_at", Date.now().toString());
                sessionStorage.removeItem("gaurav_cf_circuit_broken");
              }
              setStatus("SUCCESS");
              if (isOpenRef.current) {
                onVerifiedRef.current();
              }
            } else {
              setFailureCount((c) => {
                const next = c + 1;
                if (next >= 2 && typeof window !== "undefined") {
                  sessionStorage.setItem("gaurav_cf_circuit_broken", "true");
                  cleanupWidget();
                }
                return next;
              });
              setStatus("ERROR");
              setErrorMessage(data.error || "Verification failed. Please try again.");
            }
          } catch {
            setFailureCount((c) => {
              const next = c + 1;
              if (next >= 2 && typeof window !== "undefined") {
                sessionStorage.setItem("gaurav_cf_circuit_broken", "true");
                cleanupWidget();
              }
              return next;
            });
            setStatus("ERROR");
            setErrorMessage("Network error during verification.");
          }
        },
        "error-callback": () => {
          setFailureCount((c) => {
            const next = Math.max(1, c + 1);
            if (next >= 2 && typeof window !== "undefined") {
              sessionStorage.setItem("gaurav_cf_circuit_broken", "true");
              cleanupWidget();
            }
            return next;
          });
          setStatus("ERROR");
          setErrorMessage("Connection conflict detected.");
        },
        "expired-callback": () => {
          if (widgetIdRef.current && window.turnstile) {
            window.turnstile.reset(widgetIdRef.current);
          }
        },
      });

      widgetIdRef.current = wId;
    } catch {
      setFailureCount((c) => {
        const next = c + 1;
        if (next >= 2 && typeof window !== "undefined") {
          sessionStorage.setItem("gaurav_cf_circuit_broken", "true");
          cleanupWidget();
        }
        return next;
      });
      setStatus("ERROR");
      setErrorMessage("Unable to connect to verification service.");
    }
  }, [isDark, cleanupWidget]);

  // Re-render Turnstile dynamically when theme toggles
  useEffect(() => {
    if (!themeMounted || typeof window === "undefined" || !window.turnstile) return;
    if (activeSubView !== "TURNSTILE") return;
    cleanupWidget();
    renderWidget();
  }, [isDark, themeMounted, activeSubView, cleanupWidget, renderWidget]);

  // 3. Render Cloudflare Turnstile eagerly in background (so it opens instantly on click)
  useEffect(() => {
    const justOpened = !prevIsOpenRef.current && isOpen;
    prevIsOpenRef.current = isOpen;

    if (typeof window === "undefined") {
      return;
    }

    // Circuit Breaker: If Cloudflare is already known to be offline/blocked in this session, switch to Fallback
    const isCircuitBroken = sessionStorage.getItem("gaurav_cf_circuit_broken") === "true";
    if (isCircuitBroken && activeSubView === "TURNSTILE" && !forcedStatus) {
      cleanupWidget();
      setSubView("FALLBACK_EMAIL");
      return;
    }

    if (activeSubView !== "TURNSTILE") {
      return;
    }

    // If widget is already initialized and in DOM, only reset if previous attempt ended in ERROR/TIMEOUT
    if (widgetIdRef.current && window.turnstile) {
      if (justOpened && (status === "ERROR" || status === "TIMEOUT")) {
        try {
          window.turnstile.reset(widgetIdRef.current);
          setStatus("READY");
          setErrorMessage(null);
        } catch {
          cleanupWidget();
          renderWidget();
        }
      }
      return;
    }

    if (window.turnstile) {
      scriptLoadedRef.current = true;
      renderWidget();
      return;
    }

    const existingScript = document.getElementById("cf-turnstile-script") as HTMLScriptElement | null;
    if (!existingScript) {
      const script = document.createElement("script");
      script.id = "cf-turnstile-script";
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      script.onload = () => {
        scriptLoadedRef.current = true;
        renderWidget();
      };
      script.onerror = () => {
        setFailureCount((c) => {
          const next = c + 1;
          if (next >= 2) {
            sessionStorage.setItem("gaurav_cf_circuit_broken", "true");
            cleanupWidget();
          }
          return next;
        });
        setStatus("ERROR");
        setErrorMessage("Failed to load security script. You can authenticate via Email OTP.");
      };
      document.head.appendChild(script);
    } else {
      const checkInterval = setInterval(() => {
        if (window.turnstile) {
          clearInterval(checkInterval);
          scriptLoadedRef.current = true;
          renderWidget();
        }
      }, 50);
      return () => clearInterval(checkInterval);
    }
  }, [isOpen, activeSubView, forcedStatus, status, renderWidget, cleanupWidget]);

  // Unmount-only cleanup (preserves widget across open/close toggles)
  useEffect(() => {
    return () => {
      cleanupWidget();
    };
  }, [cleanupWidget]);

  // Lifecycle handler for closing (resets state so next open retriggers cleanly)
  const handleCloseClick = useCallback(
    (e?: React.MouseEvent) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }

      // Reset transient error/timeout states on user dismissal
      setStatus((prev) => {
        if (prev === "ERROR" || prev === "TIMEOUT") {
          setErrorMessage(null);
          setFailureCount(0);
          return "READY";
        }
        return prev;
      });

      onClose();
    },
    [onClose]
  );

  // 4. Click outside to dismiss popover (active when open)
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDownOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as HTMLElement | null;
      // If clicking on the bubble launcher button or its children, ignore outside click
      // so the launcher button can handle its own toggle cleanly
      if (target && target.closest('button[aria-label*="Assistant"], button[aria-haspopup="dialog"]')) {
        return;
      }

      if (cardRef.current && !cardRef.current.contains(e.target as Node)) {
        handleCloseClick();
      }
    };

    document.addEventListener("mousedown", handlePointerDownOutside);
    document.addEventListener("touchstart", handlePointerDownOutside, { passive: true });

    return () => {
      document.removeEventListener("mousedown", handlePointerDownOutside);
      document.removeEventListener("touchstart", handlePointerDownOutside);
    };
  }, [isOpen, handleCloseClick]);

  // 5. Countdown timer for Fallback OTP
  useEffect(() => {
    if (activeSubView !== "FALLBACK_OTP" || countdown <= 0) return;
    const timer = setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(timer);
  }, [activeSubView, countdown]);

  const handleRetry = () => {
    setStatus("LOADING");
    setErrorMessage(null);

    if (widgetIdRef.current && window.turnstile) {
      try {
        window.turnstile.reset(widgetIdRef.current);
        setStatus("READY");
      } catch {
        renderWidget();
      }
    } else {
      renderWidget();
    }
  };

  // Fallback: Send OTP
  const handleSendFallbackOtp = async (submittedEmail: string): Promise<{ ok: boolean; error?: string }> => {
    const trimmed = submittedEmail.trim();
    if (!EMAIL_REGEX.test(trimmed)) {
      const msg = "Please enter a valid email address.";
      setFallbackError(msg);
      return { ok: false, error: msg };
    }

    setFallbackError(null);

    try {
      const res = await fetch("/api/assistant/auth/turnstile-fallback/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });

      const data = await res.json();
      if (res.ok && data.ok) {
        setFallbackChallengeId(data.challengeId);
        setSubView("FALLBACK_OTP");
        setCountdown(60);
        return { ok: true };
      } else {
        const msg = data.message || "Failed to dispatch verification code.";
        setFallbackError(msg);
        return { ok: false, error: msg };
      }
    } catch {
      const msg = "Network error. Please try again.";
      setFallbackError(msg);
      return { ok: false, error: msg };
    }
  };

  // Fallback: Verify OTP
  const handleVerifyFallbackOtp = async (codeToVerify: string): Promise<{ ok: boolean; error?: string }> => {
    if (codeToVerify.length !== 6) {
      const msg = "Please enter the complete 6-digit code.";
      setFallbackError(msg);
      return { ok: false, error: msg };
    }

    setFallbackError(null);

    try {
      const res = await fetch("/api/assistant/auth/turnstile-fallback/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challengeId: fallbackChallengeId || "ch_preview",
          email: fallbackEmail.trim() || "visitor@example.com",
          otp: codeToVerify,
        }),
      });

      const data = await res.json();
      if (res.ok && data.ok) {
        if (typeof window !== "undefined") {
          sessionStorage.setItem("gaurav_assistant_turnstile_verified_at", Date.now().toString());
          sessionStorage.removeItem("gaurav_cf_circuit_broken"); // Reset circuit breaker on success
        }
        return { ok: true };
      } else {
        const msg = data.message || "Incorrect verification code. Please try again.";
        setFallbackError(msg);
        return { ok: false, error: msg };
      }
    } catch {
      const msg = "Network error during verification.";
      setFallbackError(msg);
      return { ok: false, error: msg };
    }
  };

  // Fallback: In-place Resend OTP
  const handleResendFallbackOtp = async (): Promise<boolean> => {
    if (countdown > 0) return false;
    const res = await handleSendFallbackOtp(fallbackEmail);
    return res.ok;
  };

  // 6. Dynamic Position Calculation (Anchored above bubble, responsive for all screens)
  const getPopoverStyle = (): React.CSSProperties => {
    if (positionMode === "draggable" && customPosition && typeof window !== "undefined") {
      const isNearTop = customPosition.y < 160;
      const leftClamped = Math.min(Math.max(12, customPosition.x - 140), window.innerWidth - 316);
      return {
        position: "fixed",
        left: `${leftClamped}px`,
        top: isNearTop ? `${customPosition.y + 64}px` : `${Math.max(16, customPosition.y - 140)}px`,
        bottom: "auto",
        right: "auto",
        maxWidth: "calc(100vw - 24px)",
      };
    }

    return {
      position: "fixed",
      bottom: "calc(5rem + env(safe-area-inset-bottom, 0px))",
      right: "max(12px, calc(1.25rem + env(safe-area-inset-right, 0px)))",
      maxWidth: "calc(100vw - 24px)",
    };
  };

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, scale: 0.95, y: 6 }}
      animate={{
        opacity: isOpen ? 1 : 0,
        scale: isOpen ? 1 : 0.95,
        y: isOpen ? 0 : 6,
      }}
      transition={{ duration: 0.15, ease: "easeOut" }}
      style={{
        ...getPopoverStyle(),
        pointerEvents: isOpen ? "auto" : "none",
      }}
      aria-hidden={!isOpen}
      className={`z-[5000] select-none outline-none ring-0 border-0 focus:outline-none focus:ring-0 active:outline-none active:ring-0 ${
        activeSubView === "TURNSTILE"
          ? "w-[300px] max-w-full h-[65px] p-0 bg-transparent border-0 shadow-none overflow-visible"
          : "w-[calc(100vw-1.5rem)] sm:w-[340px] max-w-[340px] rounded-2xl p-3 sm:p-3.5 bg-white/95 dark:bg-[#000319]/95 backdrop-blur-xl border border-slate-200 dark:border-white/[0.15] shadow-[0_16px_50px_rgba(0,0,0,0.1),0_0_24px_rgba(124,58,237,0.1)] dark:shadow-[0_16px_50px_rgba(0,0,0,0.7),0_0_24px_rgba(124,58,237,0.2)] text-slate-900 dark:text-white"
      }`}
    >
      {/* Top Header - Only for Fallback Email / OTP Views */}
      {activeSubView !== "TURNSTILE" && (
        <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-slate-200 dark:border-white/[0.08]">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                setSubView("TURNSTILE");
                setFallbackError(null);
              }}
              className="w-7 h-7 sm:w-6 sm:h-6 rounded-md flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.1] transition-colors cursor-pointer"
              aria-label="Back to verification"
            >
              <IoArrowBack className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-xs font-bold text-slate-900 dark:text-white tracking-tight">
                {activeSubView === "FALLBACK_EMAIL"
                  ? "Email Verification"
                  : "Enter 6-Digit Code"}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-neutral-400 font-mono tracking-wider uppercase">
                • Email Code
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCloseClick}
            className="w-7 h-7 sm:w-6 sm:h-6 rounded-md flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.1] transition-colors cursor-pointer"
            aria-label="Close"
          >
            <IoClose className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* VIEW 1: Standard Turnstile Popover View */}
      {activeSubView === "TURNSTILE" && (
        <div className="relative w-[300px] max-w-full h-[65px] overflow-visible outline-none ring-0">
          {/* Turnstile Native Widget Container with subtle, refined border masking Cloudflare's harsh native white line */}
          <div
            className={`relative w-[300px] max-w-full h-[65px] rounded-lg overflow-hidden border border-slate-200 dark:border-white/[0.15] bg-[#FAFAFA] dark:bg-[#222222] shadow-[0_8px_24px_rgba(0,0,0,0.06)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.5)] transition-opacity duration-150 ${
              activeStatus === "ERROR" || activeStatus === "TIMEOUT" ? "hidden" : "opacity-100"
            }`}
          >
            {/* Loading placeholder while Turnstile is initializing/fetching challenge */}
            {(!widgetIdRef.current || activeStatus === "LOADING") && (
              <div className="absolute inset-0 z-0 flex items-center justify-between px-3.5 bg-[#FAFAFA] dark:bg-[#222222] text-slate-500 dark:text-neutral-400 select-none">
                <div className="flex items-center gap-2">
                  <CgSpinner className="w-4 h-4 animate-spin text-[#f38020]" />
                  <span className="text-xs font-medium text-slate-700 dark:text-neutral-300">
                    Connecting security check...
                  </span>
                </div>
                <span className="text-[10px] font-semibold tracking-wider uppercase text-slate-400 dark:text-neutral-500">
                  Cloudflare
                </span>
              </div>
            )}

            <div
              ref={containerRef}
              style={{ clipPath: "inset(1px round 4px)" }}
              className="relative z-10 w-[300px] max-w-full h-[65px] overflow-hidden outline-none ring-0 border-0 focus:outline-none focus:ring-0 active:outline-none active:ring-0 [&_iframe]:outline-none [&_iframe]:border-0 [&_iframe]:ring-0"
            />
          </div>

          {/* Robust Multi-Tier Error Lifecycle */}
          {(activeStatus === "ERROR" || activeStatus === "TIMEOUT") && (
            <div className="w-full space-y-2 p-2.5 rounded-2xl bg-white/95 dark:bg-[#000319]/95 backdrop-blur-xl border border-slate-200 dark:border-white/[0.15] shadow-[0_16px_50px_rgba(0,0,0,0.1)] dark:shadow-[0_16px_50px_rgba(0,0,0,0.7)] animate-in fade-in duration-150">
              {activeFailureCount <= 1 ? (
                <>
                  <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/25 text-amber-900 dark:text-amber-300 text-xs flex items-start gap-2 text-left">
                    <IoWarningOutline className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                    <div>
                      <div className="font-semibold text-amber-900 dark:text-amber-200">Connection hiccup (Attempt 1 of 2)</div>
                      <div className="text-[11px] text-amber-800 dark:text-amber-300/80 mt-0.5">
                        {activeErrorMessage || "Unable to connect. Click retry to try again."}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={handleRetry}
                      className="w-full py-2.5 sm:py-1.5 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.1] dark:hover:bg-white/[0.18] text-slate-900 dark:text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-slate-300 dark:border-white/[0.1] min-h-[40px]"
                    >
                      <IoRefresh className="w-3.5 h-3.5 text-[#f38020]" />
                      <span>Retry (1 left)</span>
                    </button>

                    <div className="text-center pt-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          cleanupWidget();
                          setSubView("FALLBACK_EMAIL");
                          setFallbackError(null);
                        }}
                        className="text-[11px] text-slate-600 hover:text-purple-700 dark:text-neutral-400 dark:hover:text-purple transition-colors cursor-pointer py-1"
                      >
                        Or skip directly to Email code &rarr;
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                /* Stage 2: Threshold Exceeded (failureCount >= 2) - Hard Handover / Kill Switch for Cloudflare */
                <>
                  <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple/15 border border-purple-200 dark:border-purple/30 text-slate-900 dark:text-white text-xs flex items-start gap-2 text-left">
                    <IoShieldCheckmark className="w-4 h-4 shrink-0 text-purple-600 dark:text-purple mt-0.5" />
                    <div>
                      <div className="font-semibold text-purple-900 dark:text-[#CBACF9]">Connection unavailable</div>
                      <div className="text-[11px] text-slate-700 dark:text-neutral-300 mt-0.5 leading-relaxed">
                        Looks like there is a temporary connection conflict. Don&apos;t worry &mdash; continue directly via Email code!
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        cleanupWidget();
                        setSubView("FALLBACK_EMAIL");
                        setFallbackError(null);
                      }}
                      className="w-full py-2.5 px-3 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-[0_0_15px_rgba(124,58,237,0.3)] min-h-[42px]"
                    >
                      <IoMailOutline className="w-4 h-4" />
                      <span>Continue via Email Code</span>
                    </button>

                    {/* Only allow 1 final retry if failureCount is exactly 2; beyond 2, kill completely to avoid burning system */}
                    {activeFailureCount === 2 && (
                      <button
                        type="button"
                        onClick={handleRetry}
                        className="w-full py-1.5 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.05] dark:hover:bg-white/[0.1] text-slate-700 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white border border-slate-200 dark:border-transparent text-[11px] font-medium flex items-center justify-center gap-1 transition-colors cursor-pointer min-h-[36px]"
                      >
                        <IoRefresh className="w-3 circular-spin h-3" />
                        <span>Try Once More</span>
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}

          {/* VIEW 2 & 3: Unified Morphing Fallback Email -> 6-Digit OTP View */}
          {(activeSubView === "FALLBACK_EMAIL" || activeSubView === "FALLBACK_OTP") && (
            <div className="pt-1 animate-in fade-in duration-150">
              <SplitEmailOtpField
                email={fallbackEmail}
                onEmailChange={(val) => {
                  setFallbackEmail(val);
                  if (fallbackError) setFallbackError(null);
                }}
                onRequestOtp={handleSendFallbackOtp}
                onVerifyOtp={handleVerifyFallbackOtp}
                onDone={() => {
                  setStatus("SUCCESS");
                  setSubView("TURNSTILE");
                  cleanupWidget();
                  onVerified();
                }}
                onReturnToEmail={() => {
                  setSubView("FALLBACK_EMAIL");
                  setFallbackError(null);
                }}
                canSubmitEmail={EMAIL_REGEX.test(fallbackEmail.trim())}
                isDark={isDark}
                autoSubmit={true}
                showCountdown={false}
                externalError={fallbackError}
                emailLabel="Enter your email for a 6-digit code"
                emailPlaceholder="name@example.com"
                codeLabel="6-Digit Verification Code"
                submitLabel="Send Verification Code"
                submittingLabel="Sending Code..."
                verifyLabel="Verify & Open Assistant"
                verifyingLabel="Verifying Code..."
                verifiedLabel="Verified"
                backLabel="Change email"
                onResendOtp={handleResendFallbackOtp}
                resendLabel={countdown > 0 ? `Resend in ${countdown}s` : "Resend Code"}
                resendDisabled={countdown > 0}
              />
            </div>
          )}
    </motion.div>
  );
};
