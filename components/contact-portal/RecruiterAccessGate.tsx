"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  FaShieldAlt,
  FaCheck,
  FaPhone,
  FaCode,
  FaFilePdf,
  FaExclamationTriangle,
  FaBriefcase,
  FaSearch,
  FaChevronDown,
} from "react-icons/fa";
import { validateEmailWithTypo, getAutocorrectedEmail } from "@/lib/recruiter/validation";
import { getSubdomainUrl } from "@/lib/theme/navigation";
import { getTurnstileSiteKey } from "@/lib/security/turnstile-client";
import { SplitEmailOtpField } from "@/components/ui/split-field";

interface CountryOption {
  code: string;
  name: string;
  dialCode: string;
  flag: string;
  placeholder: string;
}

const GLOBAL_COUNTRIES: CountryOption[] = [
  { code: "IN", name: "India", dialCode: "+91", flag: "🇮🇳", placeholder: "98765 43210" },
  { code: "US", name: "United States", dialCode: "+1", flag: "🇺🇸", placeholder: "(555) 000-0000" },
  { code: "GB", name: "United Kingdom", dialCode: "+44", flag: "🇬🇧", placeholder: "7911 123456" },
  { code: "CA", name: "Canada", dialCode: "+1", flag: "🇨🇦", placeholder: "(555) 000-0000" },
  { code: "DE", name: "Germany", dialCode: "+49", flag: "🇩🇪", placeholder: "151 12345678" },
  { code: "FR", name: "France", dialCode: "+33", flag: "🇫🇷", placeholder: "6 12 34 56 78" },
  { code: "AU", name: "Australia", dialCode: "+61", flag: "🇦🇺", placeholder: "412 345 678" },
  { code: "SG", name: "Singapore", dialCode: "+65", flag: "🇸🇬", placeholder: "8123 4567" },
  { code: "AE", name: "UAE", dialCode: "+971", flag: "🇦🇪", placeholder: "50 123 4567" },
  { code: "NL", name: "Netherlands", dialCode: "+31", flag: "🇳🇱", placeholder: "6 12345678" },
  { code: "CH", name: "Switzerland", dialCode: "+41", flag: "🇨🇭", placeholder: "79 123 45 67" },
  { code: "SE", name: "Sweden", dialCode: "+46", flag: "🇸🇪", placeholder: "70 123 45 67" },
  { code: "IE", name: "Ireland", dialCode: "+353", flag: "🇮🇪", placeholder: "87 123 4567" },
  { code: "JP", name: "Japan", dialCode: "+81", flag: "🇯🇵", placeholder: "90 1234 5678" },
  { code: "ES", name: "Spain", dialCode: "+34", flag: "🇪🇸", placeholder: "612 34 56 78" },
  { code: "IT", name: "Italy", dialCode: "+39", flag: "🇮🇹", placeholder: "312 345 6789" },
  { code: "BR", name: "Brazil", dialCode: "+55", flag: "🇧🇷", placeholder: "11 91234-5678" },
  { code: "ZA", name: "South Africa", dialCode: "+27", flag: "🇿🇦", placeholder: "71 123 4567" },
  { code: "NZ", name: "New Zealand", dialCode: "+64", flag: "🇳🇿", placeholder: "21 123 456" },
  { code: "IL", name: "Israel", dialCode: "+972", flag: "🇮🇱", placeholder: "50 123 4567" },
  { code: "PL", name: "Poland", dialCode: "+48", flag: "🇵🇱", placeholder: "512 345 678" },
];

interface RecruiterAccessGateProps {
  onSuccess: (recruiter: { name: string; company: string; email: string }) => void;
}

// Field Validators for HR / Recruiter Intake
const validateName = (val: string): string | null => {
  const trimmed = val.trim();
  if (!trimmed) return "Please enter your full name.";
  if (trimmed.length < 2) return "Name must be at least 2 characters.";
  if (trimmed.length > 80) return "Name cannot exceed 80 characters.";
  if (!/^[a-zA-ZÀ-ÿ\s'.-]+$/.test(trimmed)) {
    return "Please enter a valid name using letters only.";
  }
  return null;
};

const validateCompany = (val: string): string | null => {
  const trimmed = val.trim();
  if (!trimmed) return "Please enter your company or organization.";
  if (trimmed.length < 2) return "Company name must be at least 2 characters.";
  if (trimmed.length > 100) return "Company name cannot exceed 100 characters.";
  if (!/[a-zA-Z0-9]{2,}/.test(trimmed)) {
    return "Please enter a valid company name.";
  }
  return null;
};


const validatePhone = (val: string): string | null => {
  const trimmed = val.trim();
  if (!trimmed) return null; // Phone is optional
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 7) {
    return "Phone number is too short (min 7 digits).";
  }
  if (digits.length > 15) {
    return "Phone number is too long (max 15 digits).";
  }
  if (/^(\d)\1+$/.test(digits)) {
    return "Please enter a valid phone number.";
  }
  return null;
};

export function RecruiterAccessGate({ onSuccess }: RecruiterAccessGateProps) {
  // Step 1: Info Form, Step 2: OTP Verification
  const [step, setStep] = useState<"FORM" | "OTP">("FORM");

  // Form State
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [selectedCountry, setSelectedCountry] = useState<CountryOption>(GLOBAL_COUNTRIES[0]);
  const [isCountryDropdownOpen, setIsCountryDropdownOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");
  const countryDropdownRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);

  // Field validation and touched tracking
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const emailValidation = validateEmailWithTypo(email);

  const fieldErrors = {
    name: validateName(name),
    company: validateCompany(company),
    email: emailValidation.isValid ? null : (emailValidation.error || "Please enter a valid email."),
    phone: validatePhone(phoneNumber),
  };

  const handleBlur = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  // Close searchable country dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (countryDropdownRef.current && !countryDropdownRef.current.contains(e.target as Node)) {
        setIsCountryDropdownOpen(false);
      }
    };
    if (isCountryDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      setTimeout(() => searchInputRef.current?.focus(), 40);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isCountryDropdownOpen]);

  const filteredCountries = GLOBAL_COUNTRIES.filter((c) => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q) ||
      c.dialCode.includes(q)
    );
  });

  // OTP State
  const [challengeId, setChallengeId] = useState("");
  const [remainingAttempts, setRemainingAttempts] = useState<number | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const verifiedRecruiterRef = useRef<{ name: string; company: string; email: string } | null>(null);

  // Status & Feedback
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);

  // Setup Turnstile Script
  const turnstileSiteKey =
    process.env.NEXT_PUBLIC_RECRUITER_TURNSTILE_SITE_KEY ||
    process.env.NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY ||
    "0x4AAAAAAGC9IJm9wk-xm7O2";

  const renderTurnstile = useCallback(() => {
    if (typeof window === "undefined" || !turnstileContainerRef.current) return;
    const win = window as unknown as {
      turnstile?: {
        render: (
          el: HTMLElement,
          opts: {
            sitekey: string;
            action?: string;
            callback: (token: string) => void;
            "error-callback"?: () => void;
            "expired-callback"?: () => void;
            theme?: "dark" | "light" | "auto";
          }
        ) => string;
        reset: (id: string) => void;
        remove: (id: string) => void;
      };
    };

    if (!win.turnstile) return;

    if (turnstileWidgetIdRef.current) {
      try {
        win.turnstile.remove(turnstileWidgetIdRef.current);
      } catch {
        // ignore
      }
      turnstileWidgetIdRef.current = null;
    }

    try {
      const activeSiteKey = getTurnstileSiteKey(turnstileSiteKey);
      const id = win.turnstile.render(turnstileContainerRef.current, {
        sitekey: activeSiteKey,
        action: "contact_portal",
        theme: "light",
        callback: (token: string) => {
          setTurnstileToken(token);
        },
        "expired-callback": () => {
          setTurnstileToken(null);
          if (turnstileWidgetIdRef.current && win.turnstile) {
            try {
              win.turnstile.reset(turnstileWidgetIdRef.current);
            } catch {
              // ignore
            }
          }
        },
        "error-callback": () => {
          if (process.env.NODE_ENV === "development") {
            setTurnstileToken("dev_bypass_token");
            return;
          }
          setTurnstileToken(null);
        },
      });
      turnstileWidgetIdRef.current = id;
    } catch (err) {
      console.warn("Turnstile render error:", err);
    }
  }, [turnstileSiteKey]);

  useEffect(() => {
    if (step !== "FORM") return;
    const win = window as unknown as { turnstile?: unknown };
    if (win.turnstile && turnstileContainerRef.current) {
      renderTurnstile();
    }
  }, [step, renderTurnstile]);

  useEffect(() => {
    if (step !== "FORM") return;

    const win = window as unknown as { turnstile?: unknown };
    if (!win.turnstile) {
      const scriptId = "cf-turnstile-script";
      if (!document.getElementById(scriptId)) {
        const script = document.createElement("script");
        script.id = scriptId;
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        script.onload = () => {
          renderTurnstile();
        };
        document.head.appendChild(script);
      }
    } else {
      renderTurnstile();
    }

    return () => {
      if (
        turnstileWidgetIdRef.current &&
        (window as unknown as { turnstile?: { remove: (id: string) => void } }).turnstile
      ) {
        try {
          (window as unknown as { turnstile: { remove: (id: string) => void } }).turnstile.remove(
            turnstileWidgetIdRef.current
          );
        } catch {
          // ignore
        }
        turnstileWidgetIdRef.current = null;
      }
    };
  }, [step, renderTurnstile]);

  // Resend Cooldown Countdown
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  // 1. Validate Extra Fields before SplitEmailOtpField submits
  const handleBeforeEmailSubmit = (): boolean => {
    setTouched({ name: true, company: true, email: true, phone: true });
    if (fieldErrors.name || fieldErrors.company || fieldErrors.phone) {
      setErrorMessage("Please correct the highlighted fields before proceeding.");
      return false;
    }
    return true;
  };

  // 2. Submit Access Request -> Validates Inputs & Sends OTP
  const handleRequestOtp = async (submittedEmail: string): Promise<{ ok: boolean; error?: string }> => {
    setTouched({ name: true, company: true, email: true, phone: true });

    const finalEmail = getAutocorrectedEmail(submittedEmail.trim());
    if (finalEmail !== email) {
      setEmail(finalEmail);
    }

    const currentEmailValidation = validateEmailWithTypo(finalEmail);
    if (fieldErrors.name || fieldErrors.company || !currentEmailValidation.isValid || fieldErrors.phone) {
      const msg = currentEmailValidation.error || "Please correct the highlighted fields before proceeding.";
      setErrorMessage(msg);
      return { ok: false, error: msg };
    }

    let effectiveToken = turnstileToken;
    if (!effectiveToken && process.env.NODE_ENV === "development") {
      effectiveToken = "dev_bypass_token";
    }

    if (!effectiveToken) {
      const msg = "Please complete the Cloudflare security verification below.";
      setErrorMessage(msg);
      return { ok: false, error: msg };
    }

    setErrorMessage(null);

    try {
      const cleanPhone = phoneNumber.trim();
      const fullPhone = cleanPhone ? `${selectedCountry.dialCode} ${cleanPhone}` : undefined;

      const res = await fetch("/api/contact-portal/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          company: company.trim(),
          email: finalEmail,
          phone: fullPhone,
          turnstileToken: effectiveToken,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        if (
          turnstileWidgetIdRef.current &&
          (window as unknown as { turnstile?: { reset: (id: string) => void } }).turnstile
        ) {
          try {
            (window as unknown as { turnstile: { reset: (id: string) => void } }).turnstile.reset(
              turnstileWidgetIdRef.current
            );
          } catch {
            // ignore
          }
        }
        setTurnstileToken(null);
        const msg = data.error || "Failed to send verification code. Please try again.";
        setErrorMessage(msg);
        return { ok: false, error: msg };
      }

      setChallengeId(data.data.challengeId);
      setStep("OTP");
      setResendCooldown(60);
      setSuccessNotice(`Verification code sent to ${finalEmail}`);
      return { ok: true };
    } catch {
      const msg = "Network error. Please check your connection and retry.";
      setErrorMessage(msg);
      return { ok: false, error: msg };
    }
  };

  // 3. Submit 6-Digit Code -> Verifies OTP & Issues Session Cookie
  const handleVerifyOtp = async (code: string): Promise<{ ok: boolean; error?: string }> => {
    if (code.trim().length !== 6) {
      const msg = "Please enter the 6-digit access code.";
      setErrorMessage(msg);
      return { ok: false, error: msg };
    }

    setErrorMessage(null);

    try {
      const res = await fetch("/api/contact-portal/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challengeId,
          code: code.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        const msg = data.error || "Verification failed.";
        setErrorMessage(msg);
        if (typeof data.remainingAttempts === "number") {
          setRemainingAttempts(data.remainingAttempts);
        }
        return { ok: false, error: msg };
      }

      verifiedRecruiterRef.current = data.data.recruiter;
      return { ok: true };
    } catch {
      const msg = "Verification request failed. Please try again.";
      setErrorMessage(msg);
      return { ok: false, error: msg };
    }
  };

  // 4. In-Place Resend OTP
  const handleResend = async (): Promise<boolean> => {
    if (resendCooldown > 0) return false;
    setErrorMessage(null);

    try {
      const cleanPhone = phoneNumber.trim();
      const fullPhone = cleanPhone ? `${selectedCountry.dialCode} ${cleanPhone}` : undefined;
      const finalEmail = getAutocorrectedEmail(email.trim());

      const res = await fetch("/api/contact-portal/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          company: company.trim(),
          email: finalEmail,
          phone: fullPhone,
          turnstileToken: turnstileToken || "client_direct_token",
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMessage(data.error || "Failed to resend code.");
        return false;
      }

      setChallengeId(data.data.challengeId);
      setResendCooldown(60);
      setSuccessNotice("New 6-digit code sent!");
      return true;
    } catch {
      setErrorMessage("Failed to resend. Please try again.");
      return false;
    }
  };

  return (
    <div className="h-[100dvh] max-h-[100dvh] w-full flex flex-col justify-between bg-[#FFFFFF] text-black relative overflow-hidden select-none animate-in fade-in duration-150">
      {/* 1. Edge-to-Edge Top Navigation Bar */}
      <header className="w-full h-12 sm:h-[57px] bg-[#FFFFFF] px-4 sm:px-10 lg:px-16 flex items-center justify-between z-20 relative shrink-0 border-b border-[#E2E8F0]">
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="font-admin-sans text-[18px] sm:text-[24px] font-extrabold tracking-tight text-black">
            recruiter portal<span className="text-[#7C3AED]">.</span>
          </span>
          <span className="hidden sm:inline text-[#CBD5E1] text-sm">/</span>
          <span className="hidden sm:inline text-xs uppercase tracking-wider text-[#64748B] font-semibold">
            Candidate Info & Live Chat
          </span>
        </div>
      </header>

      {/* 2. Main Edge-to-Edge Workspace */}
      <main className="flex-1 min-h-0 w-full bg-[#FFFFFF] flex flex-col justify-center relative z-10 overflow-hidden">
        {/* Two-Column Edge-to-Edge Terminal on Desktop / Single View on Mobile */}
        <div className="flex-1 min-h-0 w-full flex flex-col md:flex-row relative z-10 px-4 sm:px-10 lg:px-16 py-2 sm:py-6 md:py-8 justify-center md:justify-between items-center gap-4 lg:gap-16 overflow-hidden">
          {/* Left Column: Briefing for Recruiters (Visible on md+ desktop, hidden on mobile for 100dvh single-screen view) */}
          <div className="hidden md:flex flex-1 max-w-xl lg:max-w-2xl flex-col justify-between py-2">
            <div>
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-[#F5F3FF] border border-[#DDD6FE] text-[#7C3AED] text-xs font-semibold tracking-wide uppercase mb-4">
                <FaBriefcase className="text-[11px]" />
                <span>For Recruiters & Hiring Teams</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-admin-sans tracking-tight text-black mb-4 leading-tight">
                Candidate Info & Contact<span className="text-[#7C3AED]">.</span>
              </h1>

              <p className="text-sm sm:text-base text-gray-600 leading-relaxed max-w-xl mb-8">
                Instant access to Gaurav Patil&apos;s verified resume, direct phone number, live WhatsApp chat, and technical background for hiring and interview scheduling.
              </p>

              {/* Feature Rows */}
              <div className="space-y-4 max-w-xl">
                <div className="pb-3 border-b border-[#F1F5F9] flex items-start gap-3.5">
                  <div className="w-8 h-8 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#7C3AED] text-xs shrink-0 mt-0.5">
                    <FaPhone className="text-[11px]" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
                      Direct Phone & Live Chat
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Connect directly via phone or WhatsApp for quick candidate screening and interview scheduling.
                    </p>
                  </div>
                </div>

                <div className="pb-3 border-b border-[#F1F5F9] flex items-start gap-3.5">
                  <div className="w-8 h-8 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#7C3AED] text-xs shrink-0 mt-0.5">
                    <FaCode className="text-[11px]" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
                      Technical Skills & Projects
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Review live production applications, architecture breakdowns, and full engineering background.
                    </p>
                  </div>
                </div>

                <div className="pb-3 border-b border-[#F1F5F9] flex items-start gap-3.5">
                  <div className="w-8 h-8 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#7C3AED] text-xs shrink-0 mt-0.5">
                    <FaFilePdf className="text-[11px]" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
                      Instant Resume Download
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Download the updated 1-page PDF resume or send a direct copy to your hiring inbox.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-8 text-xs text-gray-500 flex items-center gap-2">
              <FaShieldAlt className="text-emerald-600 text-xs" />
              <span>Quick 1-step email verification • No signup or password needed</span>
            </div>
          </div>

          {/* Right Column: Clean Architectural Form */}
          <div className="w-full max-w-[420px] md:max-w-none md:w-[420px] lg:w-[460px] flex flex-col justify-center shrink-0">
            {/* Mobile Header Hero */}
            <div className="md:hidden text-center mb-2 sm:mb-3">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F5F3FF] border border-[#DDD6FE] text-[#7C3AED] text-[10px] font-semibold tracking-wide uppercase mb-1">
                <FaBriefcase className="text-[9px]" />
                <span>For Recruiters & Hiring Teams</span>
              </div>
              <h1 className="text-xl font-bold tracking-tight text-black leading-tight">
                Candidate Info & Direct Chat<span className="text-[#7C3AED]">.</span>
              </h1>
              <p className="text-xs text-gray-500 mt-0.5">
                Verified resume, direct phone, and live WhatsApp chat
              </p>
            </div>

            {successNotice && (
              <div className="mb-2 sm:mb-4 p-2 sm:p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] sm:text-xs flex items-center gap-2 animate-in fade-in">
                <FaCheck className="text-emerald-600 shrink-0 text-[10px] sm:text-xs" />
                <span>{successNotice}</span>
              </div>
            )}

            {step === "OTP" && remainingAttempts !== null && (
              <div className="mb-2 text-[11px] font-admin-mono text-red-600 text-center">
                {remainingAttempts} attempt(s) remaining before lockout.
              </div>
            )}

            <SplitEmailOtpField
              email={email}
              onEmailChange={(val) => {
                setEmail(val);
                setErrorMessage(null);
              }}
              onEmailBlur={() => {
                handleBlur("email");
                const corrected = getAutocorrectedEmail(email);
                if (corrected !== email) {
                  setEmail(corrected);
                }
              }}
              emailSuggestion={
                email.trim().length > 4 && !emailValidation.isValid && emailValidation.suggestion
                  ? emailValidation.suggestion
                  : null
              }
              onAcceptSuggestion={() => {
                if (emailValidation.suggestion) {
                  setEmail(emailValidation.suggestion);
                  setTouched((prev) => ({ ...prev, email: false }));
                  setErrorMessage(null);
                }
              }}
              beforeEmailSubmit={handleBeforeEmailSubmit}
              onRequestOtp={handleRequestOtp}
              onVerifyOtp={handleVerifyOtp}
              onDone={() => {
                if (verifiedRecruiterRef.current) {
                  onSuccess(verifiedRecruiterRef.current);
                }
              }}
              onReturnToEmail={() => {
                setStep("FORM");
                setTurnstileToken(null);
                setErrorMessage(null);
                setSuccessNotice(null);
              }}
              canSubmitEmail={
                !fieldErrors.name &&
                !fieldErrors.company &&
                !fieldErrors.phone &&
                email.trim().includes("@") &&
                (Boolean(turnstileToken) || process.env.NODE_ENV === "development")
              }
              isDark={false}
              autoSubmit={false}
              showCountdown={false}
              externalError={errorMessage}
              emailLabel="Email or Work Email *"
              emailPlaceholder="john.doe@company.com or personal email"
              codeLabel="Enter 6-Digit Verification Code"
              submitLabel="Get Verification Code →"
              submittingLabel="Sending Code..."
              verifyLabel="View Candidate Info & Chat →"
              verifyingLabel="Verifying Code..."
              verifiedLabel="Verified"
              backLabel="Edit Details"
              onResendOtp={handleResend}
              resendLabel={resendCooldown > 0 ? `Resend (${resendCooldown}s)` : "Resend Code"}
              resendDisabled={resendCooldown > 0}
              extraFieldsNode={
                <div className="space-y-2.5 sm:space-y-3 pb-1">
                  <div>
                    <label className="block text-[11px] sm:text-xs font-semibold text-gray-700 uppercase font-admin-mono tracking-wider mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      onBlur={() => handleBlur("name")}
                      placeholder="e.g. John Doe"
                      className={`w-full h-10 sm:h-10.5 px-3 rounded-lg bg-[#FFFFFF] border text-black placeholder:text-gray-400 text-sm focus:outline-none transition shadow-2xs ${
                        touched.name && fieldErrors.name
                          ? "border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500 bg-red-50/10"
                          : "border-[#CBD5E1] focus:border-black focus:ring-1 focus:ring-black"
                      }`}
                    />
                    {touched.name && fieldErrors.name && (
                      <p className="text-[10px] text-red-600 mt-0.5 flex items-center gap-1 animate-in fade-in duration-150">
                        <FaExclamationTriangle className="text-[9px] shrink-0" />
                        <span>{fieldErrors.name}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] sm:text-xs font-semibold text-gray-700 uppercase font-admin-mono tracking-wider mb-1">
                      Company / Organization *
                    </label>
                    <input
                      type="text"
                      required
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      onBlur={() => handleBlur("company")}
                      placeholder="e.g. Acme Corp / Company"
                      className={`w-full h-10 sm:h-10.5 px-3 rounded-lg bg-[#FFFFFF] border text-black placeholder:text-gray-400 text-sm focus:outline-none transition shadow-2xs ${
                        touched.company && fieldErrors.company
                          ? "border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500 bg-red-50/10"
                          : "border-[#CBD5E1] focus:border-black focus:ring-1 focus:ring-black"
                      }`}
                    />
                    {touched.company && fieldErrors.company && (
                      <p className="text-[10px] text-red-600 mt-0.5 flex items-center gap-1 animate-in fade-in duration-150">
                        <FaExclamationTriangle className="text-[9px] shrink-0" />
                        <span>{fieldErrors.company}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] sm:text-xs font-semibold text-gray-700 uppercase font-admin-mono tracking-wider mb-1">
                      Phone / Mobile (Optional)
                    </label>
                    <div className="relative" ref={countryDropdownRef}>
                      <div
                        className={`w-full h-10 sm:h-10.5 rounded-lg bg-[#FFFFFF] border flex items-center shadow-2xs transition overflow-hidden ${
                          touched.phone && fieldErrors.phone
                            ? "border-red-500 focus-within:border-red-500 focus-within:ring-1 focus-within:ring-red-500 bg-red-50/10"
                            : "border-[#CBD5E1] focus-within:border-black focus-within:ring-1 focus-within:ring-black"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setIsCountryDropdownOpen((prev) => !prev);
                            setCountrySearch("");
                          }}
                          className="h-full px-2.5 sm:px-3 bg-[#F8FAFC] border-r border-[#CBD5E1] flex items-center gap-1.5 text-xs sm:text-sm font-medium text-black hover:bg-[#F1F5F9] transition focus:outline-none shrink-0"
                          title="Select Country Code"
                        >
                          <span className="text-sm sm:text-base leading-none">{selectedCountry.flag}</span>
                          <span className="font-admin-mono text-xs font-semibold">{selectedCountry.dialCode}</span>
                          <FaChevronDown
                            className={`text-[8px] text-gray-500 transition-transform ${
                              isCountryDropdownOpen ? "rotate-180" : ""
                            }`}
                          />
                        </button>

                        <input
                          type="tel"
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          onBlur={() => handleBlur("phone")}
                          placeholder={selectedCountry.placeholder}
                          className="flex-1 h-full px-3 bg-transparent text-black placeholder:text-gray-400 text-sm focus:outline-none"
                        />
                      </div>

                      {isCountryDropdownOpen && (
                        <div className="absolute top-full left-0 mt-1.5 w-64 max-w-[90vw] bg-white border border-[#CBD5E1] rounded-md shadow-2xl z-50 overflow-hidden animate-in fade-in duration-100 flex flex-col">
                          <div className="p-2 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center gap-2">
                            <FaSearch className="text-gray-400 text-xs shrink-0 ml-1" />
                            <input
                              ref={searchInputRef}
                              type="text"
                              value={countrySearch}
                              onChange={(e) => setCountrySearch(e.target.value)}
                              placeholder="Search country or code..."
                              className="w-full bg-transparent text-xs text-black placeholder:text-gray-400 focus:outline-none"
                            />
                            {countrySearch && (
                              <button
                                type="button"
                                onClick={() => setCountrySearch("")}
                                className="text-gray-400 hover:text-black text-xs px-1"
                              >
                                ×
                              </button>
                            )}
                          </div>

                          <div className="max-h-48 overflow-y-auto py-1">
                            {filteredCountries.length > 0 ? (
                              filteredCountries.map((c) => (
                                <button
                                  key={c.code}
                                  type="button"
                                  onClick={() => {
                                    setSelectedCountry(c);
                                    setIsCountryDropdownOpen(false);
                                    setCountrySearch("");
                                  }}
                                  className={`w-full px-3 py-1.5 text-left flex items-center justify-between text-xs transition ${
                                    selectedCountry.code === c.code
                                      ? "bg-[#F5F3FF] text-[#7C3AED] font-semibold"
                                      : "text-gray-700 hover:bg-[#F8FAFC] hover:text-black"
                                  }`}
                                >
                                  <div className="flex items-center gap-2 truncate pr-2">
                                    <span className="text-sm shrink-0">{c.flag}</span>
                                    <span className="truncate">{c.name}</span>
                                  </div>
                                  <span className="font-admin-mono text-[11px] text-gray-500 shrink-0">
                                    {c.dialCode}
                                  </span>
                                </button>
                              ))
                            ) : (
                              <div className="px-3 py-4 text-center text-xs text-gray-400 font-admin-sans">
                                No matching country
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                    {touched.phone && fieldErrors.phone && (
                      <p className="text-[10px] text-red-600 mt-0.5 flex items-center gap-1 animate-in fade-in duration-150">
                        <FaExclamationTriangle className="text-[9px] shrink-0" />
                        <span>{fieldErrors.phone}</span>
                      </p>
                    )}
                  </div>
                </div>
              }
              turnstileNode={
                <div
                  ref={turnstileContainerRef}
                  className="w-full h-[65px] min-h-[65px] max-h-[65px] flex items-center justify-center my-1 shrink-0 overflow-hidden"
                />
              }
            />
          </div>
        </div>
      </main>

      {/* 3. Edge-to-Edge Footer */}
      <footer className="w-full h-10 sm:h-[45px] bg-[#FFFFFF] px-4 sm:px-10 lg:px-16 flex items-center justify-between text-[11px] sm:text-xs text-[#64748B] z-20 relative shrink-0 border-t border-[#E2E8F0]">
        <div className="flex items-center gap-2">
          <span>recruiter portal · Gaurav Patil</span>
          <span>·</span>
          <a
            href={getSubdomainUrl("https://resume.services.gauravpatil.site")}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#7C3AED] hover:underline font-medium"
          >
            resume.services.gauravpatil.site
          </a>
        </div>
        <span className="hidden sm:inline">Direct hiring & candidate contact</span>
      </footer>
    </div>
  );
}
