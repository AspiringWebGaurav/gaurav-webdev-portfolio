"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useTheme } from "@/lib/theme";
import { getSubdomainUrl } from "@/lib/theme/navigation";
import { writeThemeCookieSync } from "@/lib/theme/cookie";
import {
  IoSunnyOutline,
  IoMoonOutline,
  IoOpenOutline,
  IoAlertCircleOutline,
} from "react-icons/io5";
import { getAutocorrectedEmail, checkEmailAbuse } from "@/lib/recruiter/validation";
import { getTurnstileSiteKey } from "@/lib/security/turnstile-client";
import {
  SplitEmailOtpField,
  SplitFieldPhase,
  Swap,
} from "@/components/ui/split-field";

const RESUME_TURNSTILE_SITE_KEY =
  process.env.NEXT_PUBLIC_RESUME_TURNSTILE_SITE_KEY ||
  process.env.NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY ||
  process.env.NEXT_PUBLIC_RESUME_GAURAVPATIL_SITE_KEY ||
  "0x4AAAAAAGC9IJm9wk-xm7O2";

interface ResumeGateModalProps {
  isOpen: boolean;
  onVerified: () => void;
  sessionExpired?: boolean;
}

export const ResumeGateModal: React.FC<ResumeGateModalProps> = ({
  isOpen,
  onVerified,
  sessionExpired = false,
}) => {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = resolvedTheme === "dark";

  const toggleTheme = () => {
    const nextTheme = isDark ? "light" : "dark";
    setTheme(nextTheme);
  };

  // Step state: "details" -> "otp"
  const [step, setStep] = useState<"details" | "otp">("details");
  const [splitPhase, setSplitPhase] = useState<SplitFieldPhase>("idle");
  const [isSuccessDismissing, setIsSuccessDismissing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsSuccessDismissing(false);
      setStep("details");
      setSplitPhase("idle");
      setChallengeId(null);
      setTurnstileToken(null);
      setIsTurnstileReady(false);
      setErrorMsg(null);
      setCountdown(300);
    }
  }, [isOpen]);

  // Single email input state
  const [email, setEmail] = useState("");
  const [emailSuggestion, setEmailSuggestion] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Turnstile state
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [isTurnstileReady, setIsTurnstileReady] = useState(false);
  const [turnstileScale, setTurnstileScale] = useState(1);
  const turnstileSlotRef = useRef<HTMLDivElement | null>(null);
  const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);

  // Status & Challenge state
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(300);

  // Helper: check both React state and DOM for Cloudflare Turnstile token
  const getEffectiveTurnstileToken = useCallback((): string | null => {
    if (turnstileToken) return turnstileToken;
    if (typeof document !== "undefined") {
      const inputEl = document.querySelector<HTMLInputElement>(
        'input[name="cf-turnstile-response"]'
      );
      if (inputEl?.value) return inputEl.value;
    }
    return null;
  }, [turnstileToken]);

  // Keep turnstileToken synced with DOM in case Cloudflare auto-verified
  useEffect(() => {
    if (turnstileToken || step !== "details" || !isOpen) return;
    const interval = setInterval(() => {
      const domToken =
        typeof document !== "undefined"
          ? document.querySelector<HTMLInputElement>(
              'input[name="cf-turnstile-response"]'
            )?.value
          : null;
      if (domToken && domToken !== turnstileToken) {
        setTurnstileToken(domToken);
        setIsTurnstileReady(true);
      }
    }, 350);
    return () => clearInterval(interval);
  }, [turnstileToken, step, isOpen]);

  // 1. Mount Turnstile script and widget
  const renderTurnstile = useCallback(() => {
    if (
      !turnstileContainerRef.current ||
      typeof window === "undefined" ||
      !window.turnstile
    ) {
      return;
    }

    try {
      if (turnstileWidgetIdRef.current) {
        try {
          window.turnstile.remove(turnstileWidgetIdRef.current);
        } catch {
          // ignore
        }
        turnstileWidgetIdRef.current = null;
      }

      turnstileContainerRef.current.innerHTML = "";

      const activeSiteKey = getTurnstileSiteKey(RESUME_TURNSTILE_SITE_KEY);

      const id = window.turnstile.render(turnstileContainerRef.current, {
        sitekey: activeSiteKey,
        theme: isDark ? "dark" : "light",
        size: "flexible",
        action: "resume_gate",
        callback: (token: string) => {
          setTurnstileToken(token);
          setIsTurnstileReady(true);
        },
        "error-callback": () => {
          if (process.env.NODE_ENV === "development") {
            setTurnstileToken("dev_bypass_token");
            setIsTurnstileReady(true);
            return;
          }
          setTurnstileToken(null);
          setIsTurnstileReady(false);
        },
        "expired-callback": () => {
          setTurnstileToken(null);
          setIsTurnstileReady(false);
          if (turnstileWidgetIdRef.current && window.turnstile) {
            try {
              window.turnstile.reset(turnstileWidgetIdRef.current);
            } catch {
              // ignore
            }
          }
        },
      });

      turnstileWidgetIdRef.current = id;
      setIsTurnstileReady(true);
    } catch (err) {
      console.warn("Turnstile initialization note:", err);
    }
  }, [isDark]);

  useEffect(() => {
    if (!isOpen || step !== "details") return;

    if (
      typeof window !== "undefined" &&
      !document.getElementById("cf-turnstile-script")
    ) {
      const script = document.createElement("script");
      script.id = "cf-turnstile-script";
      script.src =
        "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    let interval: ReturnType<typeof setInterval> | null = null;
    const tryInit = () => {
      if (
        typeof window !== "undefined" &&
        window.turnstile &&
        turnstileContainerRef.current
      ) {
        renderTurnstile();
        if (interval) clearInterval(interval);
      }
    };

    if (typeof window !== "undefined") {
      if (window.turnstile) {
        tryInit();
      } else {
        interval = setInterval(tryInit, 200);
      }
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isOpen, step, renderTurnstile]);

  // Re-render Turnstile on theme switch
  useEffect(() => {
    if (!isOpen || step !== "details" || !mounted) return;
    if (turnstileContainerRef.current && window?.turnstile) {
      renderTurnstile();
    }
  }, [isDark, isOpen, step, mounted, renderTurnstile]);

  // Keep Turnstile proportionally fitted on ultra-narrow viewports (< 300px inner width)
  useEffect(() => {
    const slot = turnstileSlotRef.current;
    if (!slot || typeof ResizeObserver === "undefined" || !isOpen || step !== "details") {
      setTurnstileScale(1);
      return;
    }
    const updateScale = () => {
      const w = slot.clientWidth;
      if (w > 0 && w < 300) {
        setTurnstileScale(w / 300);
      } else {
        setTurnstileScale(1);
      }
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(slot);
    return () => ro.disconnect();
  }, [isOpen, step]);

  // 2. Email Autocorrect & Anti-Abuse detection
  const handleEmailChange = (val: string) => {
    setEmail(val);
    if (errorMsg) setErrorMsg(null);

    const abuse = checkEmailAbuse(val);
    if (abuse.isAbusive) {
      setErrorMsg(abuse.error || "Abusive or inappropriate email addresses are not accepted.");
      return;
    }

    const corrected = getAutocorrectedEmail(val);
    if (corrected !== val.trim().toLowerCase() && val.includes("@")) {
      setEmailSuggestion(corrected);
    } else {
      setEmailSuggestion(null);
    }
  };

  const handleEmailBlur = () => {
    const trimmed = email.trim();
    if (!trimmed) return;

    const abuse = checkEmailAbuse(trimmed);
    if (abuse.isAbusive) {
      setErrorMsg(abuse.error || "Abusive or inappropriate email addresses are not accepted.");
      return;
    }

    const corrected = getAutocorrectedEmail(trimmed);
    if (corrected !== trimmed) {
      setEmail(corrected);
      setEmailSuggestion(null);
    }
  };

  // 3. Request OTP Code with anti-abuse enforcement & automatic typo correction
  const handleRequestOtp = async (
    submittedEmail: string
  ): Promise<{ ok: boolean; error?: string }> => {
    let trimmedEmail = submittedEmail.trim();

    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      const msg = "Please enter a valid email address.";
      setErrorMsg(msg);
      return { ok: false, error: msg };
    }

    const abuse = checkEmailAbuse(trimmedEmail);
    if (abuse.isAbusive) {
      const msg =
        abuse.error || "Abusive or inappropriate email addresses are not accepted.";
      setErrorMsg(msg);
      return { ok: false, error: msg };
    }

    const corrected = getAutocorrectedEmail(trimmedEmail);
    if (corrected !== trimmedEmail) {
      trimmedEmail = corrected;
      setEmail(corrected);
      setEmailSuggestion(null);
    }

    let effectiveToken = getEffectiveTurnstileToken();
    if (!effectiveToken && process.env.NODE_ENV === "development") {
      effectiveToken = "dev_bypass_token";
    }
    if (!effectiveToken) {
      const msg = "Please complete the verification check.";
      setErrorMsg(msg);
      return { ok: false, error: msg };
    }

    setErrorMsg(null);

    try {
      const res = await fetch("/api/resume/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmedEmail,
          turnstileToken: effectiveToken,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(
          data.error || "Unable to send verification code. Please try again."
        );
      }

      setChallengeId(data.data.challengeId);
      setCountdown(data.data.expiresInSeconds || 300);
      setStep("otp");
      return { ok: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to send code.";
      setErrorMsg(msg);
      if (turnstileWidgetIdRef.current && window?.turnstile) {
        try {
          window.turnstile.reset(turnstileWidgetIdRef.current);
          setTurnstileToken(null);
        } catch {
          // ignore
        }
      }
      return { ok: false, error: msg };
    }
  };

  // 4. Verify OTP Code
  const handleVerifyOtp = async (
    code: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (code.length !== 6 || !challengeId) {
      return { ok: false, error: "Invalid verification session. Please resend code." };
    }

    setErrorMsg(null);

    try {
      const res = await fetch("/api/resume/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challengeId,
          code,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Invalid code. Please try again.");
      }

      // Secure Tab-Isolated Lifecycle: Store session token in sessionStorage for this tab only
      if (typeof window !== "undefined" && data.data?.sessionToken) {
        try {
          sessionStorage.setItem("resume_tab_token", data.data.sessionToken);
          sessionStorage.setItem("resume_tab_lifecycle_state", "active");
          localStorage.setItem("resume_cookie_hint", "1");
        } catch {
          // Fallback if sessionStorage is disabled/restricted
        }
      }

      return { ok: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Verification failed.";
      setErrorMsg(msg);
      return { ok: false, error: msg };
    }
  };

  // 5. Return smoothly to Step 1 so Cloudflare Turnstile issues a fresh single-use token
  const handleReturnToEmail = useCallback(() => {
    setStep("details");
    setErrorMsg(null);
    setTurnstileToken(null);
    setIsTurnstileReady(false);
  }, []);

  // 6. Countdown timer for OTP step
  useEffect(() => {
    if (step !== "otp" || countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [step, countdown]);

  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  if (!isOpen || isSuccessDismissing) return null;

  const hasToken = !!getEffectiveTurnstileToken();
  const isAbusive = email.trim() ? checkEmailAbuse(email).isAbusive : false;
  const canSubmitEmail = hasToken && !isAbusive;
  const isOtpHeader =
    splitPhase === "gathering" ||
    splitPhase === "splitting" ||
    splitPhase === "code" ||
    splitPhase === "verifying" ||
    splitPhase === "rejected" ||
    splitPhase === "joining" ||
    splitPhase === "done";

  const turnstileNode = (
    <div
      ref={turnstileSlotRef}
      className="w-full"
      style={
        turnstileScale < 1
          ? { height: `${Math.round(65 * turnstileScale)}px`, overflow: "hidden" }
          : undefined
      }
    >
      <div
        style={{
          width: turnstileScale < 1 ? "300px" : "100%",
          minHeight: "65px",
          backgroundColor: isDark ? "#222222" : "#FAFAFA",
          borderColor: isDark ? "rgba(255, 255, 255, 0.12)" : "#CBD5E1",
          transform: turnstileScale < 1 ? `scale(${turnstileScale})` : undefined,
          transformOrigin: "top left",
        }}
        className="relative w-full rounded-xl border overflow-hidden transition-colors duration-150"
      >
        {!isTurnstileReady && (
          <div
            style={{
              backgroundColor: isDark ? "rgba(255, 255, 255, 0.03)" : "#F8FAFC",
              color: isDark ? "#64748B" : "#94A3B8",
            }}
            className="absolute inset-0 flex items-center justify-center gap-2 text-xs font-medium pointer-events-none select-none animate-pulse"
          >
            <span className="w-2 h-2 rounded-full bg-purple-500/70" />
            <span>Verifying browser security...</span>
          </div>
        )}
        <div
          ref={turnstileContainerRef}
          className="block w-full"
          style={{
            width: "calc(100% + 2px)",
            minHeight: "65px",
            marginLeft: "-1px",
            marginTop: "-1px",
            marginBottom: "-1px",
            lineHeight: 0,
          }}
        />
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto p-3 sm:p-6 bg-slate-950/65 dark:bg-black/85 backdrop-blur-xl animate-in fade-in duration-300"
      role="dialog"
      aria-modal="true"
    >
      {/* Ambient subtle radial glow behind the card */}
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] bg-gradient-to-tr from-purple-500/10 via-indigo-500/10 to-transparent rounded-full blur-[110px] pointer-events-none" />

      {/* High-End Engineered Card */}
      <div
        style={{
          maxWidth: "432px",
          width: "100%",
          backgroundColor: isDark ? "#0E0D17" : "#FFFFFF",
          borderColor: isDark ? "rgba(255, 255, 255, 0.09)" : "rgba(226, 232, 240, 0.9)",
          color: isDark ? "#FFFFFF" : "#0F172A",
          boxShadow: isDark
            ? "0 0 0 1px rgba(255, 255, 255, 0.08), 0 1px 0 0 rgba(255, 255, 255, 0.12) inset, 0 24px 64px -12px rgba(0, 0, 0, 0.9)"
            : "0 0 0 1px rgba(0, 0, 0, 0.05), 0 2px 4px rgba(0, 0, 0, 0.02), 0 12px 32px -4px rgba(15, 23, 42, 0.08), 0 24px 64px -12px rgba(15, 23, 42, 0.14)",
        }}
        className="relative my-auto w-full border rounded-2xl sm:rounded-3xl p-4 sm:p-7 transition-all duration-200"
      >
        {/* Minimal Tactile Theme Switcher */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          title={isDark ? "Switch to light theme" : "Switch to dark theme"}
          style={{
            backgroundColor: isDark ? "rgba(255, 255, 255, 0.05)" : "rgba(241, 245, 249, 0.8)",
            borderColor: isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(226, 232, 240, 0.8)",
            color: isDark ? "#FBBF24" : "#64748B",
          }}
          className="absolute top-3.5 right-3.5 sm:top-5 sm:right-5 w-8 h-8 rounded-full border flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer shadow-xs"
        >
          {isDark ? (
            <IoSunnyOutline className="w-4 h-4 text-amber-400" />
          ) : (
            <IoMoonOutline className="w-4 h-4" />
          )}
        </button>

        {/* Clean Header with smooth phase swap */}
        <div className="text-center mb-5 pt-1 px-8 sm:px-6">
          <Swap id={isOtpHeader ? "otp-header" : "email-header"} className="block">
            {!isOtpHeader ? (
              <div>
                <h2
                  style={{ color: isDark ? "#FFFFFF" : "#0F172A" }}
                  className="text-3xl sm:text-[36px] font-black tracking-tight leading-none"
                >
                  Gaurav Patil
                </h2>
                <p
                  style={{ color: isDark ? "#C084FC" : "#7C3AED" }}
                  className="text-xs sm:text-sm font-semibold tracking-wide mt-2"
                >
                  Full Stack Software Engineer
                </p>
                <p
                  style={{ color: isDark ? "#94A3B8" : "#64748B" }}
                  className="text-[11px] sm:text-xs mt-2 leading-relaxed max-w-[290px] sm:max-w-[310px] mx-auto text-balance"
                >
                  To prevent bot spam, please enter your email to view the resume.
                </p>
              </div>
            ) : (
              <div>
                <h2
                  style={{ color: isDark ? "#FFFFFF" : "#0F172A" }}
                  className="text-3xl sm:text-[34px] font-black tracking-tight leading-none"
                >
                  Verification Code
                </h2>
                <p
                  style={{ color: isDark ? "#94A3B8" : "#64748B" }}
                  className="text-xs sm:text-sm mt-2 leading-relaxed max-w-[300px] mx-auto"
                >
                  Enter the 6-digit verification code sent to {email}
                </p>
              </div>
            )}
          </Swap>
        </div>

        {sessionExpired && !errorMsg && (
          <div
            style={{
              backgroundColor: isDark ? "rgba(180, 83, 9, 0.2)" : "#FFFBEB",
              borderColor: isDark ? "rgba(217, 119, 6, 0.4)" : "#FDE68A",
              color: isDark ? "#FCD34D" : "#B45309",
            }}
            className="mb-4 p-3 rounded-xl border text-xs flex items-center gap-2 animate-in fade-in duration-150"
          >
            <IoAlertCircleOutline className="w-4 h-4 shrink-0 text-amber-500" />
            <span>
              Session expired after 30 minutes for security protection. Please
              re-enter your email to view.
            </span>
          </div>
        )}

        {/* Morphing SplitField Email -> 6-Digit OTP Flow */}
        <SplitEmailOtpField
          email={email}
          onEmailChange={handleEmailChange}
          onEmailBlur={handleEmailBlur}
          emailSuggestion={emailSuggestion}
          onAcceptSuggestion={() => {
            if (emailSuggestion) {
              setEmail(emailSuggestion);
              setEmailSuggestion(null);
              setErrorMsg(null);
            }
          }}
          onRequestOtp={handleRequestOtp}
          onVerifyOtp={handleVerifyOtp}
          onDone={() => {
            setIsSuccessDismissing(true);
            onVerified();
          }}
          onReturnToEmail={handleReturnToEmail}
          onPhaseChange={setSplitPhase}
          canSubmitEmail={canSubmitEmail}
          isDark={isDark}
          countdownText={formatCountdown(countdown)}
          countdownExpired={countdown <= 0}
          externalError={errorMsg}
          turnstileNode={turnstileNode}
        />

        {/* Modal Navigation Dock */}
        <div
          style={{
            borderColor: isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(226, 232, 240, 0.8)",
            borderTopWidth: "1px",
            borderTopStyle: "solid",
          }}
          className="mt-4 pt-4"
        >
          <div
            style={{
              backgroundColor: isDark ? "rgba(255, 255, 255, 0.03)" : "#F8FAFC",
              borderColor: isDark ? "rgba(255, 255, 255, 0.07)" : "#E2E8F0",
            }}
            className="grid grid-cols-3 gap-1 p-1 rounded-xl border text-[10px] sm:text-[11px] font-medium"
          >
            <a
              href={
                mounted
                  ? getSubdomainUrl("https://gauravpatil.site", resolvedTheme)
                  : "https://gauravpatil.site"
              }
              target="_blank"
              rel="noopener noreferrer"
              suppressHydrationWarning
              onClick={() => writeThemeCookieSync(resolvedTheme)}
              title="Portfolio — Gaurav Patil"
              style={{ color: isDark ? "#A1A1AA" : "#64748B" }}
              className="py-1.5 px-1 sm:px-2 rounded-lg text-center flex items-center justify-center gap-1 whitespace-nowrap transition-all duration-150 group cursor-pointer hover:bg-white dark:hover:bg-white/10 hover:text-slate-950 dark:hover:text-white hover:shadow-xs active:scale-[0.98]"
            >
              <span className="truncate">Portfolio</span>
              <IoOpenOutline className="w-2.5 h-2.5 shrink-0 opacity-50 group-hover:opacity-100 transition-opacity" />
            </a>

            <a
              href={
                mounted
                  ? getSubdomainUrl(
                      "https://contact.services.gauravpatil.site",
                      resolvedTheme
                    )
                  : "https://contact.services.gauravpatil.site"
              }
              target="_blank"
              rel="noopener noreferrer"
              suppressHydrationWarning
              onClick={() => writeThemeCookieSync(resolvedTheme)}
              title="Recruiter Portal — Direct Messaging"
              style={{ color: isDark ? "#A1A1AA" : "#64748B" }}
              className="py-1.5 px-1 sm:px-2 rounded-lg text-center flex items-center justify-center gap-1 whitespace-nowrap transition-all duration-150 group cursor-pointer hover:bg-white dark:hover:bg-white/10 hover:text-purple-600 dark:hover:text-purple-400 hover:shadow-xs active:scale-[0.98]"
            >
              <span className="truncate">Recruiter Portal</span>
              <IoOpenOutline className="w-2.5 h-2.5 shrink-0 opacity-50 group-hover:opacity-100 transition-opacity" />
            </a>

            <a
              href={
                mounted
                  ? getSubdomainUrl("https://gauravpatil.site/#contact", resolvedTheme)
                  : "https://gauravpatil.site/#contact"
              }
              target="_blank"
              rel="noopener noreferrer"
              suppressHydrationWarning
              onClick={() => writeThemeCookieSync(resolvedTheme)}
              title="Gaurav Patil — Full Stack Software Engineer Building Production-Ready Digital Systems"
              style={{ color: isDark ? "#A1A1AA" : "#64748B" }}
              className="py-1.5 px-1 sm:px-2 rounded-lg text-center flex items-center justify-center gap-1 whitespace-nowrap transition-all duration-150 group cursor-pointer hover:bg-white dark:hover:bg-white/10 hover:text-slate-950 dark:hover:text-white hover:shadow-xs active:scale-[0.98]"
            >
              <span className="truncate">Submit Form</span>
              <IoOpenOutline className="w-2.5 h-2.5 shrink-0 opacity-50 group-hover:opacity-100 transition-opacity" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
