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
import { getTurnstileSiteKey } from "@/lib/security/turnstile-client";
import { SplitEmailOtpField } from "@/components/ui/split-field";

interface DragCoordinates {
  x: number;
  y: number;
}

export type TurnstileGateStatus =
  | "LOADING"
  | "READY"
  | "VERIFYING"
  | "SUCCESS"
  | "ERROR"
  | "TIMEOUT";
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

const EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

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
  const [status, setStatus] = useState<TurnstileGateStatus>(
    typeof window !== "undefined" && window.turnstile ? "READY" : "LOADING"
  );
  const [subView, setSubView] = useState<TurnstileGateSubView>("TURNSTILE");
  const [failureCount, setFailureCount] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [fallbackEmail, setFallbackEmail] = useState("");
  const [fallbackChallengeId, setFallbackChallengeId] = useState("");
  const [fallbackError, setFallbackError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(60);
  const [isWidgetMounted, setIsWidgetMounted] = useState(false);

  const activeStatus = forcedStatus || status;
  const activeSubView = forcedSubView || subView;
  const activeFailureCount = forcedFailureCount !== undefined ? forcedFailureCount : failureCount;
  const activeErrorMessage = forcedErrorMessage || errorMessage;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const isOpenRef = useRef(isOpen);
  const onVerifiedRef = useRef(onVerified);
  const prevIsOpenRef = useRef(false);

  useEffect(() => {
    isOpenRef.current = isOpen;
    onVerifiedRef.current = onVerified;
  }, [isOpen, onVerified]);

  const cleanupWidget = useCallback(() => {
    if (typeof window !== "undefined" && window.turnstile && widgetIdRef.current) {
      try {
        window.turnstile.remove(widgetIdRef.current);
      } catch {}
      widgetIdRef.current = null;
    }
    setIsWidgetMounted(false);
    if (containerRef.current) {
      containerRef.current.innerHTML = "";
    }
  }, []);

  const renderWidget = useCallback(() => {
    if (!containerRef.current || typeof window === "undefined" || !window.turnstile) return;
    if (widgetIdRef.current) return;

    try {
      setStatus("READY");
      setErrorMessage(null);

      const siteKeyToUse = getActiveSiteKey();
      const wId = window.turnstile.render(containerRef.current, {
        sitekey: siteKeyToUse,
        theme: "dark",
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
                sessionStorage.setItem(
                  "gaurav_assistant_turnstile_verified_at",
                  Date.now().toString()
                );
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
              const extractedError =
                typeof data?.error === "string"
                  ? data.error
                  : data?.error && typeof data.error === "object" && "message" in data.error && typeof (data.error as { message?: unknown }).message === "string"
                    ? (data.error as { message: string }).message
                    : "Verification failed. Please try again.";
              setErrorMessage(extractedError);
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
      setIsWidgetMounted(true);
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
  }, [cleanupWidget]);

  // Lazy-load & initialize Turnstile only when gate is opened
  useEffect(() => {
    const justOpened = !prevIsOpenRef.current && isOpen;
    prevIsOpenRef.current = isOpen;

    if (!isOpen || typeof window === "undefined") {
      return;
    }

    const isCircuitBroken = sessionStorage.getItem("gaurav_cf_circuit_broken") === "true";
    if (isCircuitBroken && activeSubView === "TURNSTILE" && !forcedStatus) {
      queueMicrotask(() => {
        cleanupWidget();
        setSubView("FALLBACK_EMAIL");
      });
      return;
    }

    if (activeSubView !== "TURNSTILE") {
      return;
    }

    if (widgetIdRef.current && window.turnstile) {
      if (justOpened && (status === "ERROR" || status === "TIMEOUT")) {
        try {
          window.turnstile.reset(widgetIdRef.current);
          queueMicrotask(() => {
            setStatus("READY");
            setErrorMessage(null);
          });
        } catch {
          queueMicrotask(() => {
            cleanupWidget();
            renderWidget();
          });
        }
      }
      return;
    }

    if (window.turnstile) {
      queueMicrotask(() => {
        renderWidget();
      });
      return;
    }

    const handleScriptError = () => {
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

    const existingScript = document.getElementById("cf-turnstile-script") as HTMLScriptElement | null;
    if (!existingScript) {
      const script = document.createElement("script");
      script.id = "cf-turnstile-script";
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      script.dataset.turnstileState = "loading";
      script.onload = () => {
        script.dataset.turnstileState = "loaded";
        renderWidget();
      };
      script.onerror = () => {
        script.dataset.turnstileState = "error";
        handleScriptError();
      };
      document.head.appendChild(script);
    } else {
      if (existingScript.dataset.turnstileState === "error") {
        queueMicrotask(handleScriptError);
        return;
      }

      const onLoad = () => {
        existingScript.dataset.turnstileState = "loaded";
        clearInterval(checkInterval);
        clearTimeout(timeoutId);
        renderWidget();
      };
      const onError = () => {
        existingScript.dataset.turnstileState = "error";
        clearInterval(checkInterval);
        clearTimeout(timeoutId);
        handleScriptError();
      };

      existingScript.addEventListener("load", onLoad, { once: true });
      existingScript.addEventListener("error", onError, { once: true });

      const checkInterval = setInterval(() => {
        if (window.turnstile) {
          clearInterval(checkInterval);
          clearTimeout(timeoutId);
          renderWidget();
        } else if (existingScript.dataset.turnstileState === "error") {
          clearInterval(checkInterval);
          clearTimeout(timeoutId);
          handleScriptError();
        }
      }, 60);

      const timeoutId = setTimeout(() => {
        if (!window.turnstile) {
          clearInterval(checkInterval);
          existingScript.dataset.turnstileState = "error";
          handleScriptError();
        }
      }, 10000);

      return () => {
        clearInterval(checkInterval);
        clearTimeout(timeoutId);
        existingScript.removeEventListener("load", onLoad);
        existingScript.removeEventListener("error", onError);
      };
    }
  }, [isOpen, activeSubView, forcedStatus, status, renderWidget, cleanupWidget]);

  useEffect(() => {
    return () => {
      cleanupWidget();
    };
  }, [cleanupWidget]);

  const handleCloseClick = useCallback(
    (e?: React.MouseEvent) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }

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

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDownOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button[aria-label*="Assistant"], button[aria-haspopup="dialog"]')) {
        return;
      }

      if (cardRef.current && !cardRef.current.contains(e.target as Node)) {
        handleCloseClick();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        handleCloseClick();
      }
    };

    document.addEventListener("mousedown", handlePointerDownOutside);
    document.addEventListener("touchstart", handlePointerDownOutside, { passive: true });
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDownOutside);
      document.removeEventListener("touchstart", handlePointerDownOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, handleCloseClick]);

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

  const handleSendFallbackOtp = async (
    submittedEmail: string
  ): Promise<{ ok: boolean; error?: string }> => {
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

  const handleVerifyFallbackOtp = async (
    codeToVerify: string
  ): Promise<{ ok: boolean; error?: string }> => {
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
          sessionStorage.setItem(
            "gaurav_assistant_turnstile_verified_at",
            Date.now().toString()
          );
          sessionStorage.removeItem("gaurav_cf_circuit_broken");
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

  const handleResendFallbackOtp = async (): Promise<boolean> => {
    if (countdown > 0) return false;
    const res = await handleSendFallbackOtp(fallbackEmail);
    return res.ok;
  };

  const getPopoverStyle = (): React.CSSProperties => {
    if (positionMode === "draggable" && customPosition && typeof window !== "undefined") {
      const isNearTop = customPosition.y < 160;
      const leftClamped = Math.min(Math.max(10, customPosition.x - 140), window.innerWidth - 310);
      return {
        position: "fixed",
        left: `${leftClamped}px`,
        top: isNearTop ? `${customPosition.y + 64}px` : `${Math.max(16, customPosition.y - 140)}px`,
        bottom: "auto",
        right: "auto",
        maxWidth: "calc(100vw - 20px)",
      };
    }

    return {
      position: "fixed",
      bottom: "calc(5rem + env(safe-area-inset-bottom, 0px))",
      right:
        activeSubView === "TURNSTILE"
          ? "clamp(10px, calc(50vw - 150px), calc(1.25rem + env(safe-area-inset-right, 0px)))"
          : "max(10px, calc(1.25rem + env(safe-area-inset-right, 0px)))",
      maxWidth: "calc(100vw - 20px)",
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
      data-lenis-prevent
      aria-hidden={!isOpen}
      className={`z-[5000] select-none outline-none focus:outline-none ${
        activeSubView === "TURNSTILE"
          ? "w-[300px] max-w-[calc(100vw-20px)] min-h-[65px] p-0 bg-transparent border-0 shadow-none overflow-visible"
          : "w-[calc(100vw-1.25rem)] sm:w-[340px] max-w-[340px] rounded-2xl p-3.5 bg-[#141414]/95 backdrop-blur-xl border border-[#2c2a27] shadow-[0_18px_50px_rgba(0,0,0,0.65)] text-[#ece6d8]"
      }`}
    >
      {/* Top Header - Only for Fallback Email / OTP Views */}
      {activeSubView !== "TURNSTILE" && (
        <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-[#2c2a27]">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                setSubView("TURNSTILE");
                setFallbackError(null);
              }}
              className="w-8 h-8 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-[#a7a194] hover:text-[#ece6d8] hover:bg-[#1a1917] transition-colors cursor-pointer touch-manipulation"
              aria-label="Back to verification"
            >
              <IoArrowBack className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-sans text-[13px] font-semibold text-[#ece6d8] tracking-normal leading-snug truncate">
                {activeSubView === "FALLBACK_EMAIL"
                  ? "Email Verification"
                  : "Enter 6-Digit Code"}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCloseClick}
            className="w-8 h-8 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-[#a7a194] hover:text-[#ece6d8] hover:bg-[#1a1917] transition-colors cursor-pointer touch-manipulation"
            aria-label="Close"
          >
            <IoClose className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* VIEW 1: Standard Turnstile Popover View */}
      {activeSubView === "TURNSTILE" && (
        <div className="relative w-[300px] max-w-full min-h-[65px] overflow-visible outline-none">
          <div
            className={`relative w-[300px] max-w-full h-[65px] rounded-xl overflow-hidden border border-[#2c2a27] bg-[#1a1917] shadow-[0_12px_32px_rgba(0,0,0,0.55)] transition-opacity duration-150 ${
              activeStatus === "ERROR" || activeStatus === "TIMEOUT" ? "hidden" : "opacity-100"
            }`}
          >
            {(!isWidgetMounted || activeStatus === "LOADING") && (
              <div className="absolute inset-0 z-0 flex items-center justify-between px-3.5 bg-[#1a1917] text-[#a7a194] select-none">
                <div className="flex items-center gap-2 min-w-0">
                  <CgSpinner className="w-4 h-4 animate-spin text-[#ff4d1f] shrink-0" />
                  <span className="text-xs font-medium text-[#ece6d8] truncate">
                    Connecting security check...
                  </span>
                </div>
                <span className="font-mono text-[9.5px] font-semibold tracking-wider uppercase text-[#a7a194] shrink-0">
                  Cloudflare
                </span>
              </div>
            )}

            <div
              ref={containerRef}
              style={{ clipPath: "inset(1px round 6px)" }}
              className="relative z-10 w-[300px] max-w-full h-[65px] overflow-hidden outline-none [&_iframe]:outline-none [&_iframe]:border-0 [&_iframe]:!pointer-events-auto"
            />
          </div>

          {/* Multi-Tier Error Lifecycle */}
          {(activeStatus === "ERROR" || activeStatus === "TIMEOUT") && (
            <div className="w-full space-y-2.5 p-3 rounded-2xl bg-[#141414]/95 backdrop-blur-xl border border-[#2c2a27] shadow-[0_18px_50px_rgba(0,0,0,0.65)]">
              {activeFailureCount <= 1 ? (
                <>
                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-200 text-xs flex items-start gap-2 text-left">
                    <IoWarningOutline className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                    <div>
                      <div className="font-semibold text-amber-200">
                        Connection hiccup (Attempt 1 of 2)
                      </div>
                      <div className="text-[11px] text-amber-200/80 mt-0.5">
                        {activeErrorMessage || "Unable to connect. Click retry to try again."}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={handleRetry}
                      className="w-full min-h-[42px] py-2 px-3 rounded-xl bg-[#1a1917] hover:bg-[#24221f] text-[#ece6d8] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-[#2c2a27] touch-manipulation"
                    >
                      <IoRefresh className="w-3.5 h-3.5 text-[#ff4d1f]" />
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
                        className="text-[11px] text-[#a7a194] hover:text-[#ff4d1f] transition-colors cursor-pointer py-1"
                      >
                        Or skip directly to Email code &rarr;
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="p-2.5 rounded-xl bg-[#ff4d1f]/10 border border-[#ff4d1f]/25 text-[#ece6d8] text-xs flex items-start gap-2 text-left">
                    <IoShieldCheckmark className="w-4 h-4 shrink-0 text-[#ff4d1f] mt-0.5" />
                    <div>
                      <div className="font-semibold text-[#ece6d8]">Connection unavailable</div>
                      <div className="text-[11px] text-[#a7a194] mt-0.5 leading-relaxed">
                        Temporary connection conflict. Continue directly via Email code.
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
                      className="w-full min-h-[44px] py-2.5 px-3 rounded-xl bg-[#ff4d1f] hover:bg-[#ff5e33] text-[#141414] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer touch-manipulation"
                    >
                      <IoMailOutline className="w-4 h-4" />
                      <span>Continue via Email Code</span>
                    </button>

                    {activeFailureCount === 2 && (
                      <button
                        type="button"
                        onClick={handleRetry}
                        className="w-full min-h-[38px] py-1.5 px-3 rounded-xl bg-[#1a1917] hover:bg-[#24221f] text-[#a7a194] hover:text-[#ece6d8] border border-[#2c2a27] text-[11px] font-medium flex items-center justify-center gap-1 transition-colors cursor-pointer touch-manipulation"
                      >
                        <IoRefresh className="w-3 h-3" />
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
        <div className="pt-1">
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
            isDark={true}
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
