"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { IoKeyOutline } from "react-icons/io5";
import Link from "next/link";
import { LiveChatLearnMoreModal } from "./LiveChatLearnMoreModal";
import { SplitOtpOnlyField } from "@/components/ui/split-field";
import type { LiveChatSessionData } from "../types";

interface LiveChatOtpVerifyProps {
  challengeId: string;
  email: string;
  name: string;
  onVerified: (session: LiveChatSessionData) => void;
  onRestart: () => void;
}

export const LiveChatOtpVerify: React.FC<LiveChatOtpVerifyProps> = ({
  challengeId: initialChallengeId,
  email,
  name,
  onVerified,
  onRestart,
}) => {
  const [challengeId, setChallengeId] = useState(initialChallengeId);
  const [error, setError] = useState<string | null>(null);
  const [remainingAttempts, setRemainingAttempts] = useState<number | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [cooldown, setCooldown] = useState(60);
  const [showLearnMore, setShowLearnMore] = useState(false);
  const verifiedSessionRef = useRef<LiveChatSessionData | null>(null);

  // 60-second cooldown timer
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const isVerifyingRef = useRef(false);

  const executeVerify = useCallback(
    async (otpCode: string): Promise<{ ok: boolean; error?: string }> => {
      if (otpCode.length !== 6 || isVerifyingRef.current || isLocked) {
        return { ok: false };
      }

      isVerifyingRef.current = true;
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
            const msg = "Verification challenge locked due to too many failed attempts. Please request a new code.";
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
      } finally {
        isVerifyingRef.current = false;
      }
    },
    [challengeId, isLocked]
  );

  const handleResend = async (): Promise<boolean> => {
    if (cooldown > 0) return false;

    setError(null);

    try {
      const res = await fetch("/api/assistant/auth/otp/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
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
    <div className="flex-1 w-full h-full overflow-y-auto flex flex-col items-center justify-center p-3.5 sm:p-6 bg-white select-none">
      <div className="w-full max-w-[390px] sm:max-w-[410px] my-auto flex flex-col space-y-3 sm:space-y-4">
        {/* 1. Header */}
        <div className="flex items-center space-x-2.5 sm:space-x-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#F5F3FF] border border-[#DDD6FE] flex items-center justify-center text-[#7C3AED] shadow-2xs shrink-0">
            <IoKeyOutline className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
          </div>
          <div>
            <h3 className="font-bold text-base sm:text-[19px] text-neutral-950 tracking-tight leading-tight">
              {name ? `Hi ${name.split(" ")[0]}, enter code` : "Enter verification code"}
            </h3>
            <p className="text-[11px] sm:text-xs text-neutral-600 truncate max-w-[280px] font-normal">
              Sent to <strong className="text-neutral-900 font-semibold">{email}</strong>
            </p>
          </div>
        </div>

        {/* Remaining attempts indicator */}
        {remainingAttempts !== null && remainingAttempts > 0 && !isLocked && (
          <p className="text-[10.5px] sm:text-[11px] text-amber-700 font-medium text-center">
            {remainingAttempts} attempt{remainingAttempts === 1 ? "" : "s"} remaining before lockout.
          </p>
        )}

        {/* 2. Gooey 6-Digit SplitOtpOnlyField */}
        <SplitOtpOnlyField
          isDark={false}
          autoSubmit={true}
          disabled={isLocked}
          codeLabel="6-Digit Verification Code"
          verifyLabel="Verify & Connect"
          verifyingLabel="Verifying code & connecting..."
          verifiedLabel="Verified"
          externalError={error}
          onVerifyOtp={executeVerify}
          onDone={() => {
            if (verifiedSessionRef.current) {
              onVerified(verifiedSessionRef.current);
            }
          }}
          onResendOtp={handleResend}
          resendLabel={cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
          resendDisabled={cooldown > 0 || isLocked}
          onBack={cooldown > 0 || isLocked ? undefined : onRestart}
          backLabel="Change email"
        />

        {/* 3. Integrated Secondary Action & Terms/Privacy/Learn more */}
        <div className="pt-1 sm:pt-1.5 text-center text-[10.5px] sm:text-[11px] text-neutral-500 space-y-1 sm:space-y-1.5">
          <p>
            By entering, you agree to our{" "}
            <Link
              href="/terms?focus=assistant#assistant-terms"
              target="_blank"
              className="text-neutral-700 hover:text-[#7C3AED] font-medium underline-offset-2 hover:underline"
            >
              Terms
            </Link>{" "}
            &amp;{" "}
            <Link
              href="/privacy?focus=assistant#assistant-privacy"
              target="_blank"
              className="text-neutral-700 hover:text-[#7C3AED] font-medium underline-offset-2 hover:underline"
            >
              Privacy
            </Link>
            .{" "}
            <button
              type="button"
              onClick={() => setShowLearnMore(true)}
              className="text-[#7C3AED] hover:text-[#6D28D9] font-medium underline-offset-2 hover:underline cursor-pointer inline"
            >
              Learn more
            </button>
            .
          </p>
          <p className="text-[10px] text-neutral-400">
            Code expires in 5 minutes. Check spam folder if not received.
          </p>
        </div>
      </div>

      {/* Non-Technical Learn More Modal */}
      <LiveChatLearnMoreModal
        isOpen={showLearnMore}
        onClose={() => setShowLearnMore(false)}
      />
    </div>
  );
};



