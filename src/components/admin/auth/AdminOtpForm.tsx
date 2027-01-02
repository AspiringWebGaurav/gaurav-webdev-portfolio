"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FaTriangleExclamation,
  FaCheck,
  FaShieldHalved,
  FaCircleNotch,
  FaKey,
} from "react-icons/fa6";
import { AdminPanelLoader } from "../overview/AdminPanelLoader";
import { SplitOtpOnlyField } from "@/components/ui/split-field";
import {
  type AuthStatusApiResponse,
  type AuthVerifyApiResponse,
  type AuthResendApiResponse,
  type AuthFallbackApiResponse,
} from "@/lib/admin/auth";

export type AuthUiStage = "PRIMARY_OTP" | "AWAITING_IP" | "FALLBACK_PASSCODE";

export const AdminOtpForm: React.FC = () => {
  const router = useRouter();

  // Active Flow Stage
  const [stage, setStage] = useState<AuthUiStage>("PRIMARY_OTP");

  // Verification & feedback state
  const isSubmittingRef = useRef(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const isSuccessRef = useRef(false);
  const pendingIpVerificationRef = useRef(false);
  const [isResending, setIsResending] = useState(false);
  const [isRequestingFallback, setIsRequestingFallback] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [remainingAttempts, setRemainingAttempts] = useState<number | null>(3);
  const [isInvalidated, setIsInvalidated] = useState(false);

  // Form-Scoped Server-Authoritative Timestamps
  const [clockOffset, setClockOffset] = useState<number>(0);
  const [resendAvailableAt, setResendAvailableAt] = useState<number | null>(null);
  const [fallbackResendAvailableAt, setFallbackResendAvailableAt] = useState<number | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [resendCount, setResendCount] = useState<number>(0);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());

  // Strictly Conditional IP Polling refs
  const pollingDeadlineRef = useRef<number | null>(null);
  const stopPollingFnRef = useRef<((reason: string) => void) | null>(null);

  const navigationTimeoutsRef = useRef<NodeJS.Timeout[]>([]);

  const scheduleTimeout = useCallback((fn: () => void, delayMs: number) => {
    const t = setTimeout(fn, delayMs);
    navigationTimeoutsRef.current.push(t);
    return t;
  }, []);

  // Cleanup all timers and polling on unmount
  useEffect(() => {
    return () => {
      navigationTimeoutsRef.current.forEach((t) => clearTimeout(t));
      navigationTimeoutsRef.current = [];
      if (stopPollingFnRef.current) stopPollingFnRef.current("UNMOUNT");
    };
  }, []);

  // 2. Form-Scoped 1000ms Ticker & Visibility Change Listener
  useEffect(() => {
    const handleSync = () => {
      setNowTick(Date.now());
    };
    document.addEventListener("visibilitychange", handleSync);
    window.addEventListener("focus", handleSync);
    const interval = setInterval(() => {
      setNowTick(Date.now());
    }, 1000);
    return () => {
      document.removeEventListener("visibilitychange", handleSync);
      window.removeEventListener("focus", handleSync);
      clearInterval(interval);
    };
  }, []);

  // 3. Initial Server-Authoritative Status Hydration on Mount
  useEffect(() => {
    let isMounted = true;
    const hydrateInitialStatus = async () => {
      try {
        const res = await fetch("/api/admin/auth/otp/status", { cache: "no-store" });
        const data: AuthStatusApiResponse = await res.json();
        if (!isMounted) return;

        if (data.status === "VERIFIED") {
          isSuccessRef.current = true;
          setIsSuccess(true);
          return;
        }

        if (data.status === "EXPIRED" || data.status === "INVALIDATED" || data.status === "UNAUTHORIZED") {
          setIsInvalidated(true);
          setRemainingAttempts(null);
          setErrorMsg(
            data.error && !data.error.toLowerCase().includes("not found")
              ? data.error
              : "Verification session expired. Redirecting to sign in..."
          );
          scheduleTimeout(() => {
            router.push("/admin/login?error=Session+expired");
          }, 1500);
          return;
        }

        if (data.serverTime) {
          const offset = data.serverTime - Date.now();
          setClockOffset(offset);
        }
        if (data.resendAvailableAt) setResendAvailableAt(data.resendAvailableAt);
        if (data.fallbackResendAvailableAt) setFallbackResendAvailableAt(data.fallbackResendAvailableAt);
        if (data.expiresAt) setExpiresAt(data.expiresAt);
        if (typeof data.remainingAttempts === "number") setRemainingAttempts(data.remainingAttempts);
        if (typeof data.resendCount === "number") setResendCount(data.resendCount);

        if (data.primaryOtpVerified && !data.ipVerified) {
          setStage("AWAITING_IP");
        }
      } catch {
        // Non-blocking initial hydration fallback
      }
    };

    hydrateInitialStatus();
    return () => {
      isMounted = false;
    };
  }, [router, scheduleTimeout]);

  // 4. Wall-Clock Derived Countdowns (in seconds)
  const authoritativeNow = nowTick + clockOffset;
  const primaryCooldown = resendAvailableAt
    ? Math.max(0, Math.ceil((resendAvailableAt - authoritativeNow) / 1000))
    : 0;
  const fallbackCooldown = fallbackResendAvailableAt
    ? Math.max(0, Math.ceil((fallbackResendAvailableAt - authoritativeNow) / 1000))
    : 0;
  const challengeExpirySec = expiresAt
    ? Math.max(0, Math.ceil((expiresAt - authoritativeNow) / 1000))
    : null;

  // 5. Expiry Gate Watcher
  useEffect(() => {
    if (challengeExpirySec !== null && challengeExpirySec <= 0 && !isSuccess && !isInvalidated) {
      setIsInvalidated(true);
      setRemainingAttempts(null);
      setErrorMsg("Your verification code has expired. Please restart sign-in.");
    }
  }, [challengeExpirySec, isSuccess, isInvalidated]);

  // 6. Single-Flight Primary OTP Verification
  const handleVerifyPrimaryOtp = useCallback(async (otpCode: string): Promise<{ ok: boolean; error?: string }> => {
    if (isSubmittingRef.current || isInvalidated || isSuccessRef.current) {
      return { ok: false };
    }

    const cleanCode = otpCode.trim();
    if (cleanCode.length !== 6) {
      return { ok: false, error: "Please enter all 6 digits of your verification code." };
    }

    isSubmittingRef.current = true;
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/admin/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ otp: cleanCode }),
      });

      const data: AuthVerifyApiResponse = await res.json();

      if (!res.ok || !data.success) {
        const isServerInvalidated =
          data.invalidated === true ||
          (typeof data.remainingAttempts === "number" && data.remainingAttempts <= 0);

        if (typeof data.remainingAttempts === "number") {
          setRemainingAttempts(data.remainingAttempts);
        }

        if (isServerInvalidated) {
          setIsInvalidated(true);
          setRemainingAttempts(0);
          const msg = data.error || "Maximum verification attempts exceeded. Redirecting to sign in...";
          setErrorMsg(msg);
          scheduleTimeout(() => {
            router.push("/admin/login?error=Challenge+invalidated");
          }, 2500);
          return { ok: false, error: msg };
        }

        const msg = data.error || "Incorrect verification code. Please try again.";
        setErrorMsg(msg);
        return { ok: false, error: msg };
      }

      // Case: New IP Authorization Required -> Switch to AWAITING_IP holding state after join sweep
      if (data.requiresIpVerification) {
        pendingIpVerificationRef.current = true;
        if (typeof data.remainingAttempts === "number") {
          setRemainingAttempts(data.remainingAttempts);
        }
        setSuccessMsg(null);
        setErrorMsg(null);
        return { ok: true };
      }

      // Case: Primary OTP Verified and IP is immediately trusted (Session already issued by server)
      pendingIpVerificationRef.current = false;
      setErrorMsg(null);
      return { ok: true };
    } catch {
      const msg = "Connection interrupted. Your attempt was not counted. Please try again.";
      setErrorMsg(msg);
      return { ok: false, error: msg };
    } finally {
      isSubmittingRef.current = false;
    }
  }, [router, scheduleTimeout, isInvalidated]);

  // 7. Single-Flight Fallback Passcode Verification
  const handleVerifyFallbackPasscode = useCallback(async (passcode: string): Promise<{ ok: boolean; error?: string }> => {
    if (isSubmittingRef.current || isInvalidated || isSuccessRef.current) {
      return { ok: false };
    }

    const cleanPasscode = passcode.trim();
    if (cleanPasscode.length !== 6) {
      return { ok: false, error: "Please enter all 6 digits of your authorization passcode." };
    }

    isSubmittingRef.current = true;
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/admin/auth/otp/fallback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify", passcode: cleanPasscode }),
      });

      const data: AuthFallbackApiResponse = await res.json();

      if (!res.ok || !data.success) {
        const isServerInvalidated =
          data.invalidated === true ||
          (typeof data.remainingAttempts === "number" && data.remainingAttempts <= 0);

        if (typeof data.remainingAttempts === "number") {
          setRemainingAttempts(data.remainingAttempts);
        }

        if (isServerInvalidated) {
          setIsInvalidated(true);
          setRemainingAttempts(0);
          const msg = data.error || "Maximum verification attempts exceeded. Redirecting to sign in...";
          setErrorMsg(msg);
          scheduleTimeout(() => {
            router.push("/admin/login?error=Challenge+invalidated");
          }, 2500);
          return { ok: false, error: msg };
        }

        const msg = data.error || "Incorrect authorization passcode. Please try again.";
        setErrorMsg(msg);
        return { ok: false, error: msg };
      }

      // Success via Fallback Passcode (Session already issued by server)
      pendingIpVerificationRef.current = false;
      setErrorMsg(null);
      return { ok: true };
    } catch {
      const msg = "Connection interrupted. Your attempt was not counted. Please try again.";
      setErrorMsg(msg);
      return { ok: false, error: msg };
    } finally {
      isSubmittingRef.current = false;
    }
  }, [router, scheduleTimeout, isInvalidated]);

  // 8. Resend Primary OTP Handler (Server-Confirmed)
  const handleResendPrimaryOtp = async (): Promise<boolean> => {
    if (primaryCooldown > 0 || isResending || isInvalidated || isSubmittingRef.current || isSuccess || isSuccessRef.current) return false;

    setIsResending(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/admin/auth/otp/resend", { method: "POST" });
      const data: AuthResendApiResponse = await res.json();

      if (!res.ok || !data.success) {
        if (data.cooldownSeconds) {
          setResendAvailableAt(Date.now() + data.cooldownSeconds * 1000);
        }
        setErrorMsg(data.error || "Failed to resend verification code.");
        return false;
      }

      if (data.resendAvailableAt) {
        setResendAvailableAt(data.resendAvailableAt);
      }
      if (data.expiresAt) {
        setExpiresAt(data.expiresAt);
      }
      if (typeof data.resendCount === "number") {
        setResendCount(data.resendCount);
      }
      if (typeof data.remainingAttempts === "number") {
        setRemainingAttempts(data.remainingAttempts);
      }

      setSuccessMsg(data.message || "A fresh 6-digit verification code has been dispatched to your email.");
      return true;
    } catch {
      setErrorMsg("Network error connecting to resend service. Please try again.");
      return false;
    } finally {
      setIsResending(false);
    }
  };

  // 9. Request Fallback Passcode Handler
  const handleRequestFallbackPasscode = async (): Promise<boolean> => {
    if (isRequestingFallback || isInvalidated || isSuccessRef.current) return false;

    // Immediately stop active polling when fallback is requested
    if (stopPollingFnRef.current) {
      stopPollingFnRef.current("FALLBACK_TRIGGERED");
    }

    setIsRequestingFallback(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/admin/auth/otp/fallback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "request" }),
      });

      const data: AuthFallbackApiResponse = await res.json();

      if (!res.ok || !data.success) {
        setErrorMsg(data.error || "Failed to request authorization passcode.");
        return false;
      }

      // Switch to Fallback Passcode Input View
      setStage("FALLBACK_PASSCODE");
      if (data.fallbackResendAvailableAt) {
        setFallbackResendAvailableAt(data.fallbackResendAvailableAt);
      }
      if (typeof data.remainingAttempts === "number") {
        setRemainingAttempts(data.remainingAttempts);
      }
      setSuccessMsg(data.message || "A 6-digit passcode was sent to your registered Superadmin email.");
      return true;
    } catch {
      setErrorMsg("Network error requesting authorization passcode. Please try again.");
      return false;
    } finally {
      setIsRequestingFallback(false);
    }
  };

  // 15. Strictly Conditional Status Polling for New IP Authorization
  // Monotonic wall-clock deadline: Date.now() + 120_000 (120 seconds max total)
  useEffect(() => {
    if (stage !== "AWAITING_IP" || isSuccess || isInvalidated) return;

    if (!pollingDeadlineRef.current) {
      pollingDeadlineRef.current = Date.now() + 120_000;
    }

    let isPollingActive = true;
    const abortController = new AbortController();

    let pollTimer: ReturnType<typeof setTimeout> | null = null;
    let pollAttempt = 0;
    let stopped = false;

    const stopPolling = (reason?: string) => {
      void reason;
      if (!isPollingActive) return;
      isPollingActive = false;
      stopped = true;
      if (pollTimer) {
        clearTimeout(pollTimer);
        pollTimer = null;
      }
      abortController.abort();
      stopPollingFnRef.current = null;
    };

    stopPollingFnRef.current = stopPolling;

    const getNextDelayMs = (attempt: number) => {
      if (attempt < 2) return 4000;
      if (attempt < 5) return 6000;
      return 8000;
    };

    const scheduleNextPoll = () => {
      if (stopped) return;
      const delayMs = getNextDelayMs(pollAttempt++);
      pollTimer = setTimeout(async () => {
        if (stopped) return;

        // Check absolute wall-clock deadline
        if (Date.now() >= (pollingDeadlineRef.current || 0)) {
          stopped = true;
          stopPolling("TIMEOUT");
          setErrorMsg("IP authorization timed out. You can verify via passcode or sign in again.");
          return;
        }

        // Skip polling while tab is hidden to avoid wasted edge requests
        if (typeof document !== "undefined" && document.visibilityState !== "visible") {
          scheduleNextPoll();
          return;
        }

        try {
          const res = await fetch("/api/admin/auth/otp/status", {
            signal: abortController.signal,
            cache: "no-store",
          });

          const data: AuthStatusApiResponse = await res.json();

          if (data.status === "VERIFIED") {
            stopped = true;
            stopPolling("VERIFIED");
            isSuccessRef.current = true;
            setIsSuccess(true);
            setErrorMsg(null);
            return;
          } else if (data.status === "EXPIRED") {
            stopped = true;
            stopPolling("EXPIRED");
            setIsInvalidated(true);
            setRemainingAttempts(null);
            setErrorMsg("Verification challenge expired. Redirecting to sign in...");
            scheduleTimeout(() => {
              router.push("/admin/login?error=Session+expired");
            }, 1500);
            return;
          } else if (data.status === "UNAUTHORIZED" || data.status === "INVALIDATED") {
            stopped = true;
            stopPolling("UNAUTHORIZED");
            setIsInvalidated(true);
            setRemainingAttempts(null);
            setErrorMsg("Challenge session invalidated. Redirecting to sign in...");
            scheduleTimeout(() => {
              router.push("/admin/login");
            }, 1500);
            return;
          }
        } catch (err: unknown) {
          if ((err as Error)?.name === "AbortError") {
            return;
          }
        }

        scheduleNextPoll();
      }, delayMs);
    };

    scheduleNextPoll();

    return () => {
      stopped = true;
      if (pollTimer) clearTimeout(pollTimer);
      stopPolling("UNMOUNT");
    };
  }, [stage, isSuccess, isInvalidated, router, scheduleTimeout]);

  const hasNavigatedRef = useRef(false);
  const handleAuthComplete = useCallback(() => {
    if (!hasNavigatedRef.current) {
      hasNavigatedRef.current = true;
      window.location.replace("/admin");
    }
  }, []);

  useEffect(() => {
    if (isSuccess) {
      const fallbackTimer = setTimeout(() => {
        handleAuthComplete();
      }, 4200);
      return () => clearTimeout(fallbackTimer);
    }
  }, [isSuccess, handleAuthComplete]);

  if (isSuccess) {
    return (
      <AdminPanelLoader
        fullScreen={true}
        onComplete={handleAuthComplete}
      />
    );
  }

  return (
    <div className="w-full max-w-[420px]">
      {/* Swiss Light Main Verification Card */}
      <div className="w-full bg-[#FFFFFF] border border-[#E2E8F0] rounded-none sm:rounded-[2px] shadow-2xs overflow-hidden">
        {/* Card Header */}
        <div className="p-4 sm:p-5 space-y-1 border-b border-[#F1F5F9]">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-[#7C3AED]" />
            <span className="font-admin-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
              {stage === "PRIMARY_OTP" ? "Two-Factor Authentication" : "Security Authorization"}
            </span>
          </div>
          <h1 className="text-xl sm:text-[22px] font-bold font-admin-sans text-black tracking-[-0.03em] leading-tight">
            {stage === "PRIMARY_OTP"
              ? "Enter Verification Code."
              : stage === "AWAITING_IP"
              ? "Authorize New Location."
              : "Enter Device Passcode."}
          </h1>
          <p className="text-xs sm:text-[13px] text-[#475569] font-admin-sans leading-relaxed pt-0.5">
            {stage === "PRIMARY_OTP"
              ? "A 6-digit one-time passcode was dispatched to your Superadmin email."
              : stage === "AWAITING_IP"
              ? "We detected a sign-in attempt from an unrecognized location or device."
              : "A 6-digit passcode was sent to your registered Superadmin email to approve this device."}
          </p>
        </div>

        {/* Card Body */}
        <div className="p-4 sm:p-5 space-y-3.5 sm:space-y-4">
          {/* ========================================================================= */}
          {/* STAGE 1: AWAITING IP HOLDING VIEW                                         */}
          {/* ========================================================================= */}
          {stage === "AWAITING_IP" ? (
            <div className="space-y-3 sm:space-y-3.5">
              <div className="p-3.5 sm:p-4 bg-[#F8FAFC] border border-[#CBD5E1] rounded-sm space-y-3 shadow-2xs">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-sm bg-[#F5F3FF] border border-[#DDD6FE] flex items-center justify-center shrink-0 mt-0.5">
                    <FaShieldHalved className="w-4 h-4 text-[#7C3AED]" />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <h4 className="font-admin-sans text-xs sm:text-[13px] font-bold text-[#0F172A] tracking-tight">
                      Action Required: Check your inbox
                    </h4>
                    <p className="font-admin-sans text-[11px] sm:text-xs text-[#334155] leading-relaxed">
                      We sent a one-click authorization link to your Superadmin email. Click the link to approve this device.
                    </p>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-admin-mono text-[11px] text-[#475569]">
                    <span>Security Check:</span>
                    <span className="font-bold text-[#0F172A] px-1.5 py-0.5 bg-[#FFFFFF] border border-[#E2E8F0] rounded-xs">
                      New Device
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 font-admin-mono text-[11px] font-semibold text-[#7C3AED]">
                    <FaCircleNotch className="w-3 h-3 animate-spin" />
                    <span>Awaiting approval...</span>
                  </div>
                </div>
              </div>

              {/* Status feedback */}
              {successMsg && (
                <div className="p-2.5 sm:p-3 bg-[#F0FDF4] border border-[#86EFAC] text-[#166534] text-xs rounded-sm flex items-center gap-2 shadow-2xs">
                  <FaCheck className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                  <span className="font-admin-mono text-[11px] font-semibold">{successMsg}</span>
                </div>
              )}

              {errorMsg && (
                <div className="p-2.5 sm:p-3 bg-[#FEF2F2] border border-[#FCA5A5] text-[#991B1B] text-xs rounded-sm flex items-center gap-2 shadow-2xs">
                  <FaTriangleExclamation className="w-3.5 h-3.5 text-[#EF4444] shrink-0" />
                  <span className="font-admin-mono text-[11px]">{errorMsg}</span>
                </div>
              )}

              {/* Fallback Passcode Trigger Action */}
              <div className="p-3 sm:p-3.5 bg-[#FFFFFF] border border-[#E2E8F0] rounded-sm space-y-1.5 text-center">
                <p className="font-admin-sans text-[11px] sm:text-xs text-[#64748B]">
                  Can&apos;t access your email link right now?
                </p>
                <button
                  type="button"
                  onClick={handleRequestFallbackPasscode}
                  disabled={isRequestingFallback || isInvalidated || isSuccess}
                  className="w-full py-1.5 sm:py-2 px-3 bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#CBD5E1] text-[#7C3AED] hover:text-[#6D28D9] font-admin-mono text-xs font-bold rounded-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isRequestingFallback ? (
                    <>
                      <FaCircleNotch className="w-3 h-3 animate-spin" />
                      <span>Sending passcode to inbox...</span>
                    </>
                  ) : (
                    <>
                      <FaKey className="w-3 h-3 text-[#7C3AED]" />
                      <span>Verify with Passcode instead &rarr;</span>
                    </>
                  )}
                </button>
              </div>

              {/* Return to Login */}
              <div className="pt-0.5 text-center">
                <Link
                  href="/admin/login"
                  className="inline-flex items-center gap-1.5 font-admin-mono text-[11px] text-[#64748B] hover:text-black transition-colors font-medium cursor-pointer"
                >
                  &larr; Cancel and return to sign in
                </Link>
              </div>
            </div>
          ) : (
            /* ========================================================================= */
            /* STAGE 2 & 3: 6-DIGIT GOOEY INPUT FORM (PRIMARY OTP & FALLBACK)            */
            /* ========================================================================= */
            <div className="space-y-3 sm:space-y-3.5">
              {/* Feedback Banners */}
              {errorMsg && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="p-2.5 sm:p-3 bg-[#FEF2F2] border border-[#FCA5A5] text-[#991B1B] text-xs rounded-sm flex items-start gap-2 animate-in fade-in duration-150 shadow-2xs"
                >
                  <FaTriangleExclamation className="w-3.5 h-3.5 text-[#EF4444] shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="font-admin-mono leading-relaxed text-[11px] font-semibold">{errorMsg}</p>
                    {!isInvalidated && remainingAttempts !== null && remainingAttempts > 0 && !errorMsg.includes("remaining") && (
                      <p className="font-admin-mono text-[10px] text-[#B91C1C] mt-0.5">
                        {remainingAttempts} of 3 attempts remaining.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {successMsg && (
                <div
                  role="status"
                  aria-live="polite"
                  className="p-2.5 sm:p-3 bg-[#F0FDF4] border border-[#86EFAC] text-[#166534] text-xs rounded-sm flex items-center gap-2 animate-in fade-in duration-150 shadow-2xs"
                >
                  <FaCheck className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                  <p className="font-admin-mono font-semibold text-[11px]">{successMsg}</p>
                </div>
              )}

              {/* Gooey 6-Digit SplitOtpOnlyField */}
              <SplitOtpOnlyField
                key={stage}
                isDark={false}
                autoSubmit={true}
                disabled={isInvalidated || isSuccess}
                codeLabel={stage === "PRIMARY_OTP" ? "6-Digit Verification Code" : "6-Digit Authorization Passcode"}
                verifyLabel="Verify & Continue →"
                verifyingLabel="Verifying code..."
                verifiedLabel="Verified"
                onVerifyOtp={stage === "PRIMARY_OTP" ? handleVerifyPrimaryOtp : handleVerifyFallbackPasscode}
                onDone={() => {
                  if (pendingIpVerificationRef.current) {
                    pendingIpVerificationRef.current = false;
                    setStage("AWAITING_IP");
                  } else {
                    isSuccessRef.current = true;
                    setIsSuccess(true);
                  }
                }}
                onResendOtp={stage === "PRIMARY_OTP" ? handleResendPrimaryOtp : handleRequestFallbackPasscode}
                resendLabel={
                  stage === "PRIMARY_OTP" && resendCount >= 3
                    ? "Max resends reached"
                    : (stage === "PRIMARY_OTP" ? primaryCooldown > 0 : fallbackCooldown > 0)
                      ? `Resend in ${stage === "PRIMARY_OTP" ? primaryCooldown : fallbackCooldown}s`
                      : "Resend code"
                }
                resendDisabled={
                  (stage === "PRIMARY_OTP" ? primaryCooldown > 0 : fallbackCooldown > 0) ||
                  (stage === "PRIMARY_OTP" && resendCount >= 3) ||
                  isResending ||
                  isRequestingFallback ||
                  isInvalidated ||
                  isSuccess
                }
              />

              {/* Challenge Lifetime & Stage Navigation */}
              <div className="text-center pt-1.5 flex flex-col gap-1 border-t border-[#F1F5F9]">
                {challengeExpirySec !== null && challengeExpirySec > 0 && (
                  <p className="font-admin-mono text-[10px] text-[#94A3B8]">
                    Session security window: {Math.floor(challengeExpirySec / 60)}m{" "}
                    {String(challengeExpirySec % 60).padStart(2, "0")}s
                  </p>
                )}
                {stage === "FALLBACK_PASSCODE" && (
                  <button
                    type="button"
                    onClick={() => {
                      setStage("AWAITING_IP");
                      setErrorMsg(null);
                      setSuccessMsg(null);
                    }}
                    className="font-admin-mono text-[11px] text-[#7C3AED] hover:underline cursor-pointer"
                  >
                    &larr; Back to email approval waiting view
                  </button>
                )}
                <Link
                  href="/admin/login"
                  className="font-admin-mono text-[11px] text-[#64748B] hover:text-black transition-colors"
                >
                  &larr; Cancel and return to sign in
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};


