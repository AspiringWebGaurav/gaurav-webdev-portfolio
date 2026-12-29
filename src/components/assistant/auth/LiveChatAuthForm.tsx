"use client";

import React, { useState, useRef, useEffect } from "react";
import { ShieldCheck } from "lucide-react";
import { IoPersonOutline } from "react-icons/io5";
import { NewTabLink } from "@/components/ui/new-tab-link";
import { LiveChatLearnMoreModal } from "./LiveChatLearnMoreModal";
import { SplitEmailOtpField, type SplitFieldPhase } from "@/components/ui/split-field";
import type { LiveChatSessionData } from "../types";

interface LiveChatAuthFormProps {
  initialName?: string;
  initialEmail?: string;
  onOtpDispatched?: (challengeId: string, name: string, email: string) => void;
  onVerified?: (session: LiveChatSessionData) => void;
  onBack: () => void;
}

const EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

export const LiveChatAuthForm: React.FC<LiveChatAuthFormProps> = ({
  initialName = "",
  initialEmail = "",
  onOtpDispatched,
  onVerified,
  onBack,
}) => {
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [nameTouched, setNameTouched] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [showLearnMore, setShowLearnMore] = useState(false);
  const [splitPhase, setSplitPhase] = useState<SplitFieldPhase>("idle");
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [remainingAttempts, setRemainingAttempts] = useState<number | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const verifiedSessionRef = useRef<LiveChatSessionData | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();

  const isNameValid = cleanName.length > 0 && cleanName.length <= 100;
  const isEmailValid =
    cleanEmail.length > 0 && cleanEmail.length <= 150 && EMAIL_REGEX.test(cleanEmail);
  const isFormValid = isNameValid && isEmailValid;
  const inCodePhase =
    splitPhase === "splitting" ||
    splitPhase === "code" ||
    splitPhase === "verifying" ||
    splitPhase === "rejected" ||
    splitPhase === "joining" ||
    splitPhase === "done";

  const handleBeforeEmailSubmit = (): boolean => {
    setNameTouched(true);
    if (!cleanName || cleanName.length > 100) {
      setError("Please enter your full name.");
      return false;
    }
    return true;
  };

  const handleRequestOtp = async (
    submittedEmail: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (cooldown > 0) {
      return { ok: false, error: `Please wait ${cooldown}s before requesting another code.` };
    }

    const targetEmail = submittedEmail.trim().toLowerCase();
    setNameTouched(true);

    if (!cleanName || cleanName.length > 100) {
      const msg = "Please enter your full name.";
      setError(msg);
      return { ok: false, error: msg };
    }

    if (!targetEmail || !EMAIL_REGEX.test(targetEmail) || targetEmail.length > 150) {
      const msg = "Please enter a valid email address.";
      setError(msg);
      return { ok: false, error: msg };
    }

    setError(null);

    try {
      const res = await fetch("/api/assistant/auth/otp/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: cleanName,
          email: targetEmail,
        }),
      });

      const data = await res.json();

      if (res.ok && data.ok) {
        setChallengeId(data.challengeId);
        setCooldown(60);
        setIsLocked(false);
        setRemainingAttempts(null);
        if (!onVerified && onOtpDispatched) {
          onOtpDispatched(data.challengeId, cleanName, targetEmail);
        }
        return { ok: true };
      } else {
        if (res.status === 429) {
          const retryAfter =
            data.retryAfter ||
            (res.headers.get("Retry-After") ? parseInt(res.headers.get("Retry-After")!, 10) : 60);
          if (retryAfter && !isNaN(retryAfter)) {
            setCooldown(retryAfter);
          }
          const msg =
            data.message || "You've requested too many codes. Please wait before trying again.";
          setError(msg);
          return { ok: false, error: msg };
        }
        const msg = data.message || "Failed to send verification code. Please try again.";
        setError(msg);
        return { ok: false, error: msg };
      }
    } catch {
      const msg = "We couldn't connect. Please check your network and try again.";
      setError(msg);
      return { ok: false, error: msg };
    }
  };

  const handleVerifyOtp = async (otpCode: string): Promise<{ ok: boolean; error?: string }> => {
    if (!challengeId || isLocked) {
      return { ok: false, error: "Verification challenge unavailable. Please request a new code." };
    }

    setError(null);

    try {
      const res = await fetch("/api/assistant/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challengeId,
          otp: otpCode,
        }),
      });

      const data = await res.json();

      if (res.ok && data.ok) {
        verifiedSessionRef.current = data.session;
        return { ok: true };
      } else {
        if (data.code === "OTP_LOCKED") {
          setIsLocked(true);
          const msg =
            "Verification challenge locked due to too many failed attempts. Please request a new code.";
          setError(msg);
          return { ok: false, error: msg };
        } else if (data.code === "OTP_EXPIRED") {
          setIsLocked(true);
          const msg = "Verification code expired. Please request a new code.";
          setError(msg);
          return { ok: false, error: msg };
        } else {
          const msg = data.message || "Invalid verification code. Please try again.";
          setError(msg);
          if (data.remainingAttempts !== undefined) {
            setRemainingAttempts(data.remainingAttempts);
          }
          return { ok: false, error: msg };
        }
      }
    } catch {
      const msg = "Network error verifying code. Please try again.";
      setError(msg);
      return { ok: false, error: msg };
    }
  };

  const handleResend = async (): Promise<boolean> => {
    if (cooldown > 0) return false;
    setError(null);

    try {
      const res = await fetch("/api/assistant/auth/otp/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      });

      const data = await res.json();

      if (res.ok && data.ok) {
        setChallengeId(data.challengeId);
        setCooldown(60);
        setIsLocked(false);
        setRemainingAttempts(3);
        return true;
      } else {
        setError(data.message || "Failed to resend verification code.");
        if (data.cooldownSeconds) {
          setCooldown(data.cooldownSeconds);
        }
        return false;
      }
    } catch {
      setError("Network error requesting new code.");
      return false;
    }
  };

  return (
    <div className="flex-1 w-full h-full overflow-y-auto flex flex-col items-center justify-center px-4 py-3 sm:px-6 sm:py-4 bg-transparent select-none min-w-0 [scrollbar-width:thin] [scrollbar-color:#2c2a27_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#2c2a27]">
      <div className="w-full max-w-[390px] sm:max-w-[410px] my-auto flex flex-col space-y-3 sm:space-y-3.5 min-w-0">
        {/* 1. Header Icon & Intro */}
        <div className="flex items-center space-x-3.5 min-w-0">
          <div
            aria-hidden="true"
            className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#3a3631] bg-gradient-to-b from-[#252320] to-[#161513] shadow-[inset_0_1px_0_rgba(236,230,216,0.12),0_8px_20px_rgba(0,0,0,0.45)]"
          >
            <span className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[radial-gradient(circle_at_30%_20%,rgba(255,77,31,0.18),transparent_65%)]" />
            <ShieldCheck className="relative h-5 w-5 text-[#ff4d1f]" strokeWidth={1.9} />
            <span className="absolute -bottom-0.5 -right-0.5 flex h-2.5 w-2.5 items-center justify-center rounded-full bg-[#141414]">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            </span>
          </div>
          <div className="min-w-0 space-y-0.5">
            <h3 className="font-sans font-semibold text-[16px] sm:text-[17px] text-[#ece6d8] tracking-normal leading-snug truncate">
              {inCodePhase
                ? cleanName
                  ? `Hi ${cleanName.split(" ")[0]}, enter code`
                  : "Enter verification code"
                : "Authenticate to Chat"}
            </h3>
            <p className="text-[12px] text-[#b5afa2] font-normal leading-snug tracking-normal truncate max-w-[300px]">
              {inCodePhase ? (
                <>
                  Sent to <strong className="text-[#ece6d8] font-semibold">{cleanEmail}</strong>
                </>
              ) : (
                "Direct personal connection with Gaurav"
              )}
            </p>
          </div>
        </div>

        {/* 2. Description Box (shown in Step 1) */}
        {!inCodePhase && (
          <p className="text-[11.5px] sm:text-[12px] leading-relaxed text-[#a7a194] bg-[#1a1917] border border-[#2c2a27] rounded-xl p-3">
            To prevent spam and verify your identity, a single-use 6-digit code will be sent to your email from{" "}
            <span className="font-mono font-semibold text-[#ff4d1f] break-all">
              no-reply@gauravpatil.site
            </span>
            .
          </p>
        )}

        {/* 3. Remaining attempts indicator */}
        {inCodePhase && remainingAttempts !== null && remainingAttempts > 0 && !isLocked && (
          <p className="text-[11px] text-amber-400 font-medium text-center">
            {remainingAttempts} attempt{remainingAttempts === 1 ? "" : "s"} remaining before lockout.
          </p>
        )}

        {/* 4. Unified Morphing SplitEmailOtpField */}
        <SplitEmailOtpField
          email={email}
          onEmailChange={(val) => {
            setEmail(val);
            if (error) setError(null);
          }}
          beforeEmailSubmit={handleBeforeEmailSubmit}
          onRequestOtp={handleRequestOtp}
          onVerifyOtp={handleVerifyOtp}
          onDone={() => {
            if (verifiedSessionRef.current) {
              onVerified?.(verifiedSessionRef.current);
            }
          }}
          onReturnToEmail={() => {
            setChallengeId(null);
            setError(null);
            setIsLocked(false);
            setRemainingAttempts(null);
          }}
          onPhaseChange={setSplitPhase}
          canSubmitEmail={isFormValid && cooldown <= 0}
          isDark={true}
          autoSubmit={true}
          showCountdown={false}
          externalError={error}
          emailLabel="Email Address"
          emailPlaceholder="alex@company.com"
          codeLabel="6-Digit Verification Code"
          submitLabel={cooldown > 0 ? `Retry in ${cooldown}s` : "Continue →"}
          submittingLabel="Sending Code..."
          verifyLabel="Verify & Connect"
          verifyingLabel="Verifying code..."
          verifiedLabel="Verified"
          backLabel="Change email"
          onResendOtp={handleResend}
          resendLabel={cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
          resendDisabled={cooldown > 0 || isLocked}
          extraFieldsNode={
            <div className="pb-1">
              <label
                htmlFor="visitor-name"
                className="block text-xs font-semibold text-[#ece6d8]/85 mb-1.5"
              >
                Full Name
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#a7a194]">
                  <IoPersonOutline className="w-4 h-4" />
                </div>
                <input
                  id="visitor-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!nameTouched) setNameTouched(true);
                    if (error) setError(null);
                  }}
                  onBlur={() => setNameTouched(true)}
                  placeholder="e.g. Alex Morgan"
                  maxLength={100}
                  required
                  aria-invalid={nameTouched && !isNameValid}
                  style={{ colorScheme: "dark" }}
                  className={`w-full h-11 pl-9 pr-3.5 bg-[#1a1917] text-[#ece6d8] placeholder-[#7c776e] border rounded-xl text-base sm:text-sm font-medium focus:outline-none transition-all ${
                    nameTouched && !isNameValid
                      ? "border-rose-500/70 focus:border-rose-400 focus:ring-2 focus:ring-rose-500/20"
                      : "border-[#2c2a27] focus:border-[#ff4d1f]/80 focus:ring-2 focus:ring-[#ff4d1f]/20"
                  }`}
                />
              </div>
            </div>
          }
        />

        {/* 5. Secondary Action Block */}
        <div className="pt-1 sm:pt-2 text-center text-[11px] text-[#a7a194] space-y-1.5">
          <p>
            By continuing, you agree to our{" "}
            <NewTabLink
              href="/?view=terms"
              className="text-[#ece6d8] hover:text-[#ff4d1f] font-medium underline-offset-2 hover:underline"
            >
              Terms
            </NewTabLink>{" "}
            &amp;{" "}
            <NewTabLink
              href="/?view=privacy"
              className="text-[#ece6d8] hover:text-[#ff4d1f] font-medium underline-offset-2 hover:underline"
            >
              Privacy
            </NewTabLink>
            .{" "}
            <button
              type="button"
              onClick={() => setShowLearnMore(true)}
              className="text-[#ff4d1f] hover:text-[#ff6a42] font-medium underline-offset-2 hover:underline cursor-pointer inline"
            >
              Learn more
            </button>
            .
          </p>
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] sm:min-h-0 px-3 py-1 text-[#a7a194] hover:text-[#ece6d8] transition-colors underline cursor-pointer inline-block text-xs touch-manipulation"
          >
            &larr; Back to menu
          </button>
        </div>
      </div>

      {/* Non-Technical Learn More Modal */}
      <LiveChatLearnMoreModal isOpen={showLearnMore} onClose={() => setShowLearnMore(false)} />
    </div>
  );
};
