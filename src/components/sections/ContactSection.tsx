"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import { NewTabLink } from "@/components/ui/new-tab-link";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import { Check, CheckCircle2, Copy, Lock, Mail, X } from "lucide-react";
import { CONTACT_DETAILS, CONTACT_DRIFT_ROWS, SITE_META } from "@/data/portfolio";
import {
  DEFAULT_ROLE,
  MESSAGE_MAX_CHARS,
  MESSAGE_MAX_WORDS,
  USER_ROLES,
  countWords,
  validateEmail,
  validateMessage,
  validateName,
} from "@/lib/contact/validation";
import { getTurnstileSiteKey } from "@/lib/security/turnstile-client";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          theme?: "light" | "dark" | "auto";
          size?: "normal" | "compact" | "flexible";
          action?: string;
          callback?: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
        }
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

interface PreparedInquiry {
  name: string;
  email: string;
  topic: string;
  mailtoUrl: string;
  plainBrief: string;
  delivered: boolean;
  ownerEmailSent: boolean;
  autoReplySent: boolean;
  requestId?: string;
}

interface PendingPayload {
  name: string;
  email: string;
  topic: string;
  brief: string;
  mailtoUrl: string;
  plainBrief: string;
}

type InquiryPhase = "idle" | "verifying" | "sending" | "sent" | "error";

const DRAFT_STORAGE_KEY = "proto_contact_draft_v1";
const SESSION_LOCK_KEY = "proto_contact_submitted_session_v1";
const TURNSTILE_SCRIPT_ID = "cf-turnstile-script";
const TURNSTILE_WATCHDOG_MS = 25000;
const TURNSTILE_ERROR_GRACE_MS = 3500;

const SUCCESS_SPARKS = [
  { angle: 0, dist: 46, delay: 0.02 },
  { angle: 45, dist: 42, delay: 0.05 },
  { angle: 90, dist: 48, delay: 0.03 },
  { angle: 135, dist: 40, delay: 0.06 },
  { angle: 180, dist: 46, delay: 0.02 },
  { angle: 225, dist: 42, delay: 0.05 },
  { angle: 270, dist: 48, delay: 0.04 },
  { angle: 315, dist: 42, delay: 0.06 },
] as const;

export function ContactSection() {
  const [mobilePanel, setMobilePanel] = useState<"form" | "info">("form");
  const [selectedRole, setSelectedRole] = useState<string>(DEFAULT_ROLE);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [brief, setBrief] = useState("");
  const [touched, setTouched] = useState({ name: false, email: false, brief: false });
  const [inquiryPhase, setInquiryPhase] = useState<InquiryPhase>("idle");
  const [turnstileVerified, setTurnstileVerified] = useState(false);
  const [prepared, setPrepared] = useState<PreparedInquiry | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const mouseX = useMotionValue(-999);
  const mouseY = useMotionValue(-999);
  const infoSpotlight = useMotionTemplate`radial-gradient(420px circle at ${mouseX}px ${mouseY}px, rgba(255, 77, 31, 0.11), transparent 72%)`;

  const captchaContainerRef = useRef<HTMLDivElement | null>(null);
  const [captchaMounted, setCaptchaMounted] = useState(false);
  const widgetIdRef = useRef<string | null>(null);

  const attachCaptchaContainer = useCallback((el: HTMLDivElement | null) => {
    captchaContainerRef.current = el;
    setCaptchaMounted(Boolean(el));
  }, []);
  const pendingSubmitRef = useRef<PendingPayload | null>(null);
  const verifiedTokenRef = useRef<string | null>(null);
  const errorGraceTimerRef = useRef<number | null>(null);
  const scriptPollRef = useRef<number | null>(null);
  const watchdogRef = useRef<number | null>(null);
  const [widgetEpoch, setWidgetEpoch] = useState(0);
  const briefTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const infoRectRef = useRef<DOMRect | null>(null);
  const draftHydratedRef = useRef(false);

  // Auto-grow Message textarea smoothly up to max-height (156px), showing scrollbar only when overflowing
  useEffect(() => {
    const el = briefTextareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const nextHeight = Math.min(el.scrollHeight, 156);
    el.style.height = `${Math.max(nextHeight, 52)}px`;
    el.style.overflowY = el.scrollHeight > 156 ? "auto" : "hidden";
  }, [brief, inquiryPhase, selectedRole]);

  const messagePlaceholder =
    selectedRole === "Recruiter / Talent"
      ? "Role, company, timeline, or interview details..."
      : selectedRole === "Founder / CEO"
        ? "Product idea, scope, or how we can collaborate..."
        : selectedRole === "Engineering Lead"
          ? "Architecture challenge, stack, or team need..."
          : selectedRole === "Client / Project"
            ? "Project goals, timeline, or links (budget optional)..."
            : selectedRole === "Visitor"
              ? "Say hi, ask a question, or share feedback..."
              : "Share what's on your mind — stays confidential...";

  // Restore session submission lock (persists across reloads in the same tab/session)
  // or saved draft from localStorage once on mount (async microtask avoids hydration mismatch)
  useEffect(() => {
    if (draftHydratedRef.current) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled || draftHydratedRef.current) return;
      draftHydratedRef.current = true;
      try {
        const lockedRaw = window.sessionStorage.getItem(SESSION_LOCK_KEY);
        if (lockedRaw) {
          const locked = JSON.parse(lockedRaw) as PreparedInquiry;
          if (locked && typeof locked.email === "string" && typeof locked.mailtoUrl === "string") {
            setPrepared(locked);
            setInquiryPhase("sent");
            return;
          }
        }
      } catch {
        // ignore corrupted session lock storage
      }
      try {
        const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
        if (!raw) return;
        const saved = JSON.parse(raw) as {
          role?: string;
          name?: string;
          email?: string;
          brief?: string;
        };
        if (typeof saved.role === "string" && saved.role.trim()) {
          setSelectedRole(saved.role);
        }
        if (typeof saved.name === "string") setName(saved.name);
        if (typeof saved.email === "string") setEmail(saved.email);
        if (typeof saved.brief === "string") setBrief(saved.brief);
      } catch {
        // ignore corrupted draft storage
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist draft cleanly while editing
  useEffect(() => {
    if (!draftHydratedRef.current) return;
    try {
      if (!name && !email && !brief && selectedRole === DEFAULT_ROLE) {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
        return;
      }
      window.localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({ role: selectedRole, name, email, brief })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [selectedRole, name, email, brief]);

  const clearWatchdog = useCallback(() => {
    if (watchdogRef.current !== null) {
      window.clearTimeout(watchdogRef.current);
      watchdogRef.current = null;
    }
    if (errorGraceTimerRef.current !== null) {
      window.clearTimeout(errorGraceTimerRef.current);
      errorGraceTimerRef.current = null;
    }
    if (scriptPollRef.current !== null) {
      window.clearInterval(scriptPollRef.current);
      scriptPollRef.current = null;
    }
  }, []);

  const removeTurnstileWidget = useCallback(() => {
    verifiedTokenRef.current = null;
    if (widgetIdRef.current && window.turnstile) {
      try {
        window.turnstile.remove(widgetIdRef.current);
      } catch {
        // ignore cleanup errors
      }
    }
    widgetIdRef.current = null;
    if (captchaContainerRef.current) {
      captchaContainerRef.current.innerHTML = "";
    }
  }, []);

  // Silent lazy preload of Cloudflare Turnstile script on first user interaction
  const preloadTurnstileScript = useCallback(() => {
    if (typeof window === "undefined") return;
    if (window.turnstile) {
      setScriptLoaded(true);
      return;
    }
    const startPoll = () => {
      if (scriptPollRef.current !== null) return;
      let attempts = 0;
      scriptPollRef.current = window.setInterval(() => {
        attempts += 1;
        if (window.turnstile) {
          if (scriptPollRef.current !== null) {
            window.clearInterval(scriptPollRef.current);
            scriptPollRef.current = null;
          }
          setScriptLoaded(true);
        } else if (attempts >= 50) {
          if (scriptPollRef.current !== null) {
            window.clearInterval(scriptPollRef.current);
            scriptPollRef.current = null;
          }
        }
      }, 150);
    };
    const existing = document.getElementById(TURNSTILE_SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener("load", () => setScriptLoaded(true), { once: true });
      startPoll();
      return;
    }
    const script = document.createElement("script");
    script.id = TURNSTILE_SCRIPT_ID;
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.addEventListener("load", () => setScriptLoaded(true), { once: true });
    script.addEventListener("error", () => {
      if (pendingSubmitRef.current) {
        clearWatchdog();
        setInquiryPhase("error");
        setErrorMessage("Could not load Cloudflare security check. Please retry.");
      }
    });
    document.head.appendChild(script);
    startPoll();
  }, [clearWatchdog]);

  const submitWithToken = useCallback(
    async (token: string, payload: PendingPayload) => {
      clearWatchdog();
      setInquiryPhase("sending");
      setErrorMessage(null);
      setPrepared(null);

      try {
        const response = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: payload.name,
            email: payload.email,
            topic: payload.topic,
            brief: payload.brief,
            turnstileToken: token,
          }),
        });

        const data = (await response.json().catch(() => null)) as {
          success?: boolean;
          delivered?: boolean;
          ownerEmailSent?: boolean;
          autoReplySent?: boolean;
          requestId?: string;
          error?: string;
        } | null;

        if (!response.ok || !data?.success) {
          setErrorMessage(
            data?.error || "Unable to send inquiry right now. Please try again."
          );
          setTurnstileVerified(false);
          setInquiryPhase("error");
          if (widgetIdRef.current && window.turnstile) {
            try {
              window.turnstile.reset(widgetIdRef.current);
            } catch {
              // ignore reset errors
            }
          }
          return;
        }

        const record: PreparedInquiry = {
          name: payload.name,
          email: payload.email,
          topic: payload.topic,
          mailtoUrl: payload.mailtoUrl,
          plainBrief: payload.plainBrief,
          delivered: Boolean(data.delivered),
          ownerEmailSent: Boolean(data.ownerEmailSent ?? data.delivered),
          autoReplySent: Boolean(data.autoReplySent),
          requestId: data.requestId,
        };
        setPrepared(record);
        setCopied(false);
        setSelectedRole(DEFAULT_ROLE);
        setName("");
        setEmail("");
        setBrief("");
        setTouched({ name: false, email: false, brief: false });
        setTurnstileVerified(false);
        removeTurnstileWidget();
        setInquiryPhase("sent");
        try {
          window.sessionStorage.setItem(SESSION_LOCK_KEY, JSON.stringify(record));
        } catch {
          // ignore storage errors
        }
        try {
          window.localStorage.removeItem(DRAFT_STORAGE_KEY);
        } catch {
          // ignore storage errors
        }
      } catch {
        setErrorMessage("Network error while sending inquiry. Please try again.");
        setTurnstileVerified(false);
        setInquiryPhase("error");
      }
    },
    [clearWatchdog, removeTurnstileWidget]
  );

  // Mount Turnstile immediately when verifying/error slot actually mounts in the DOM
  useEffect(() => {
    const showWidget = inquiryPhase === "verifying" || inquiryPhase === "error";
    const container = captchaContainerRef.current;
    if (!showWidget || !captchaMounted || !scriptLoaded || !window.turnstile || !container) {
      return;
    }
    if (widgetIdRef.current) return;

    const sitekey = getTurnstileSiteKey(
      process.env.NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY ||
        process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
    );

    container.innerHTML = "";
    widgetIdRef.current = window.turnstile.render(container, {
      sitekey,
      theme: "dark",
      size: "flexible",
      action: "contact_inquiry",
      callback: (token: string) => {
        if (errorGraceTimerRef.current !== null) {
          window.clearTimeout(errorGraceTimerRef.current);
          errorGraceTimerRef.current = null;
        }
        verifiedTokenRef.current = token;
        setTurnstileVerified(true);
        setErrorMessage(null);
        const payload = pendingSubmitRef.current;
        if (payload) {
          pendingSubmitRef.current = null;
          verifiedTokenRef.current = null;
          void submitWithToken(token, payload);
        }
      },
      "expired-callback": () => {
        verifiedTokenRef.current = null;
        setTurnstileVerified(false);
        clearWatchdog();
        setInquiryPhase("error");
        setErrorMessage("Security check expired. Please verify again.");
      },
      "error-callback": () => {
        verifiedTokenRef.current = null;
        setTurnstileVerified(false);
        // Turnstile fires transient error-callback events before auto-retrying.
        // Give it a short grace window while keeping pendingSubmitRef alive so
        // if Turnstile recovers, submission completes automatically without dropping the token.
        if (errorGraceTimerRef.current !== null) {
          window.clearTimeout(errorGraceTimerRef.current);
        }
        errorGraceTimerRef.current = window.setTimeout(() => {
          errorGraceTimerRef.current = null;
          if (!verifiedTokenRef.current && pendingSubmitRef.current) {
            clearWatchdog();
            setInquiryPhase("error");
            setErrorMessage("Security verification failed. Please retry.");
          }
        }, TURNSTILE_ERROR_GRACE_MS);
      },
    });
  }, [captchaMounted, clearWatchdog, inquiryPhase, scriptLoaded, submitWithToken, widgetEpoch]);

  // Unmount cleanup
  useEffect(() => {
    return () => {
      clearWatchdog();
      removeTurnstileWidget();
    };
  }, [clearWatchdog, removeTurnstileWidget]);

  // Live memoized validation for the 0/3 -> 3/3 readiness strip
  const nameCheck = useMemo(() => validateName(name), [name]);
  const emailCheck = useMemo(() => validateEmail(email), [email]);
  const briefCheck = useMemo(() => validateMessage(brief), [brief]);
  const wordCount = useMemo(() => countWords(brief), [brief]);

  const readinessItems = useMemo(
    () => [
      { id: "name", label: "Name", done: nameCheck.isValid },
      { id: "email", label: "Email", done: emailCheck.isValid },
      { id: "brief", label: "Message", done: briefCheck.isValid },
    ],
    [briefCheck.isValid, emailCheck.isValid, nameCheck.isValid]
  );

  const completedCount = useMemo(
    () => readinessItems.filter((item) => item.done).length,
    [readinessItems]
  );
  const progressRatio = completedCount / readinessItems.length;

  const isFormReady = completedCount === readinessItems.length;
  const isBusy = inquiryPhase === "verifying" || inquiryPhase === "sending";
  const isSubmitDisabled = isBusy || (inquiryPhase !== "error" && !isFormReady);
  const showTurnstileSlot =
    inquiryPhase === "verifying" || inquiryPhase === "sending" || inquiryPhase === "error";

  const startVerification = (payload: PendingPayload, forceRemount = false) => {
    setErrorMessage(null);
    setPrepared(null);

    // Reuse a valid already-verified token immediately (prevents watchdog/retry race drops)
    if (!forceRemount && verifiedTokenRef.current) {
      const token = verifiedTokenRef.current;
      verifiedTokenRef.current = null;
      pendingSubmitRef.current = null;
      void submitWithToken(token, payload);
      return;
    }

    if (forceRemount) {
      removeTurnstileWidget();
      setWidgetEpoch((prev) => prev + 1);
    }

    setTurnstileVerified(false);
    pendingSubmitRef.current = payload;
    setInquiryPhase("verifying");
    preloadTurnstileScript();

    clearWatchdog();
    watchdogRef.current = window.setTimeout(() => {
      if (pendingSubmitRef.current && !verifiedTokenRef.current) {
        setInquiryPhase("error");
        setErrorMessage(
          "Security verification took longer than expected. Click retry to continue."
        );
      }
    }, TURNSTILE_WATCHDOG_MS);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isBusy) return;
    setMobilePanel("form");
    setTouched({ name: true, email: true, brief: true });

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanBrief = brief.trim();
    const cleanTopic = selectedRole.trim() || DEFAULT_ROLE;

    if (!nameCheck.isValid) {
      setErrorMessage(nameCheck.error || "Please enter your name.");
      return;
    }
    if (!emailCheck.isValid) {
      setErrorMessage(emailCheck.error || "Please enter a valid email address.");
      return;
    }
    if (!briefCheck.isValid) {
      setErrorMessage(briefCheck.error || "Please enter your message.");
      return;
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setErrorMessage(
        "No internet connection. Your draft is saved locally until you reconnect."
      );
      return;
    }

    const subject = `[Portfolio Inquiry] ${cleanTopic} — ${cleanName}`;
    const plainBrief = [
      `Role / Context: ${cleanTopic}`,
      `Name: ${cleanName}`,
      `Email: ${cleanEmail}`,
      "",
      "Message:",
      cleanBrief,
    ].join("\n");
    const mailtoUrl = `mailto:${SITE_META.email}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(plainBrief)}`;

    const forceRemount = inquiryPhase === "error" && !verifiedTokenRef.current;
    startVerification(
      {
        name: cleanName,
        email: cleanEmail,
        topic: cleanTopic,
        brief: cleanBrief,
        mailtoUrl,
        plainBrief,
      },
      forceRemount
    );
  };

  const handleRetryVerification = () => {
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanBrief = brief.trim();
    const cleanTopic = selectedRole.trim() || DEFAULT_ROLE;
    if (!nameCheck.isValid || !emailCheck.isValid || !briefCheck.isValid) {
      setInquiryPhase("idle");
      return;
    }
    const subject = `[Portfolio Inquiry] ${cleanTopic} — ${cleanName}`;
    const plainBrief = [
      `Role / Context: ${cleanTopic}`,
      `Name: ${cleanName}`,
      `Email: ${cleanEmail}`,
      "",
      "Message:",
      cleanBrief,
    ].join("\n");
    const mailtoUrl = `mailto:${SITE_META.email}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(plainBrief)}`;
    startVerification(
      {
        name: cleanName,
        email: cleanEmail,
        topic: cleanTopic,
        brief: cleanBrief,
        mailtoUrl,
        plainBrief,
      },
      !verifiedTokenRef.current
    );
  };

  const handleCopyBrief = async () => {
    if (!prepared) return;
    try {
      await navigator.clipboard.writeText(prepared.plainBrief);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleCopyEmail = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedEmail(value);
      window.setTimeout(() => {
        setCopiedEmail((prev) => (prev === value ? null : prev));
      }, 2200);
    } catch {
      setCopiedEmail(null);
    }
  };

  const firstName = prepared?.name.trim().split(/\s+/)[0] || "there";

  const isSuccessLocked = inquiryPhase === "sent" && Boolean(prepared);

  const captchaStateLabel =
    inquiryPhase === "sending"
      ? "Sending..."
      : inquiryPhase === "verifying"
        ? turnstileVerified
          ? "Verified"
          : "Checking..."
        : inquiryPhase === "error"
          ? "Retry check"
          : `${completedCount} / ${readinessItems.length} ready`;

  const captchaHeadTitle = showTurnstileSlot
    ? "Security verification"
    : "Protected submit";

  return (
    <section id="contact" data-8b-section="contact" aria-labelledby="contact-title">
      <h2 className="contact__rows" id="contact-title">
        {CONTACT_DRIFT_ROWS.map((row, index) => (
          <span
            key={row.id}
            className={`contact__row contact__row--${index + 1}`}
            style={{ "--len": row.charLen } as CSSProperties}
          >
            <span className="contact__text contact__text--dup" aria-hidden="true">
              {row.text}
            </span>
            <span className="contact__text">{row.text}</span>
            <span className="contact__text contact__text--dup" aria-hidden="true">
              {row.text}
            </span>
          </span>
        ))}
      </h2>

      <div className="contact__body">
        <div
          className="contact__mobile-tabs"
          role="tablist"
          aria-label="Contact view switch"
        >
          {(
            [
              { id: "form", label: "Form" },
              { id: "info", label: "Links & Info" },
            ] as const
          ).map((tab) => {
            const isActive = mobilePanel === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={
                  isActive
                    ? "contact__mobile-tab is-active"
                    : "contact__mobile-tab"
                }
                onClick={() => setMobilePanel(tab.id)}
              >
                {isActive ? (
                  <motion.span
                    layoutId="contact-mobile-tab"
                    className="contact__mobile-tab-pill"
                    aria-hidden="true"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 380, damping: 30 }
                    }
                  />
                ) : null}
                <span className="contact__mobile-tab-label">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div
          className="contact__panel--form"
          data-mobile-hidden={mobilePanel !== "form" ? "true" : undefined}
        >
        <AnimatePresence mode="wait" initial={false}>
          {isSuccessLocked && prepared ? (
            <motion.div
              key="contact-success-locked"
              className="contact__form contact__success-card"
              role="status"
              aria-live="polite"
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.98, y: -8 }}
              transition={{ type: "spring", stiffness: 300, damping: 24 }}
            >
              <div className="contact__success-top">
                <span className="contact__success-badge">
                  <span className="contact__success-dot" aria-hidden="true" />
                  <span>
                    {prepared.ownerEmailSent ? "Message Sent" : "Message Received"}
                  </span>
                </span>
                {prepared.requestId ? (
                  <span className="contact__success-ref">{prepared.requestId}</span>
                ) : null}
              </div>

              <div className="contact__success-center">
                <div className="contact__success-icon-wrap" aria-hidden="true">
                  <motion.span
                    className="contact__success-ring"
                    initial={prefersReducedMotion ? false : { scale: 0.72, opacity: 0.9 }}
                    animate={
                      prefersReducedMotion
                        ? { scale: 1, opacity: 0.4 }
                        : { scale: [0.75, 1.55], opacity: [0.9, 0] }
                    }
                    transition={{ duration: 0.95, ease: "easeOut" }}
                  />
                  {!prefersReducedMotion ? (
                    <>
                      <motion.span
                        className="contact__success-ring contact__success-ring--delayed"
                        initial={{ scale: 0.7, opacity: 0.75 }}
                        animate={{ scale: [0.7, 1.85], opacity: [0.75, 0] }}
                        transition={{ duration: 1.15, delay: 0.14, ease: "easeOut" }}
                      />
                      {SUCCESS_SPARKS.map((spark) => {
                        const rad = (spark.angle * Math.PI) / 180;
                        const tx = Math.round(Math.cos(rad) * spark.dist);
                        const ty = Math.round(Math.sin(rad) * spark.dist);
                        return (
                          <motion.span
                            key={spark.angle}
                            className="contact__spark"
                            initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                            animate={{
                              x: tx,
                              y: ty,
                              scale: [0, 1.15, 0.3],
                              opacity: [1, 1, 0],
                            }}
                            transition={{
                              duration: 0.75,
                              delay: spark.delay,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                          />
                        );
                      })}
                    </>
                  ) : null}
                  <motion.div
                    className="contact__success-icon"
                    initial={prefersReducedMotion ? false : { scale: 0.5, rotate: -10 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: "spring", stiffness: 360, damping: 18 }}
                  >
                    <CheckCircle2 className="h-7 w-7" strokeWidth={2.2} />
                  </motion.div>
                </div>

                <div>
                  <h3 className="contact__success-heading">
                    Thanks for reaching out,
                    <span className="contact__success-name">{firstName}!</span>
                  </h3>
                </div>

                <p className="contact__success-lead">
                  {prepared.ownerEmailSent
                    ? "Your message landed safely in my inbox — I'll get back to you soon!"
                    : "Your message was logged safely — I'll review your note and reply soon."}
                </p>

                <div className="contact__success-meta">
                  {prepared.ownerEmailSent && prepared.autoReplySent ? (
                    <>
                      <p>
                        A confirmation copy was sent to{" "}
                        <strong>{prepared.email}</strong> from{" "}
                        <span className="contact__success-sender">
                          hello@gauravpatil.site
                        </span>
                        .
                      </p>
                      <p className="contact__success-tip">
                        Check your spam folder if it doesn&apos;t arrive shortly.
                      </p>
                    </>
                  ) : prepared.ownerEmailSent ? (
                    <p>
                      Your note is safe with me! The automated copy from{" "}
                      <span className="contact__success-sender">
                        hello@gauravpatil.site
                      </span>{" "}
                      had a slight hiccup, so no need to send it again.
                    </p>
                  ) : (
                    <p>
                      Email delivery is momentarily in standby — you can also open your
                      note in your email app or copy it below.
                    </p>
                  )}
                  <p className="contact__session-note">
                    One inquiry per session to keep replies fast and prevent spam. Need to add something? Email me directly.
                  </p>
                </div>
              </div>

              <div className="contact__success-actions">
                <span
                  className="contact__session-lock-pill"
                  aria-label="Form locked for this browser session"
                >
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Locked for this session</span>
                </span>
                <button
                  type="button"
                  className="contact__success-btn contact__success-btn--ghost"
                  onClick={handleCopyBrief}
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 text-[#4ade80]" aria-hidden="true" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      <span>Copy message</span>
                    </>
                  )}
                </button>
                <NewTabLink
                  className="contact__success-btn contact__success-btn--ghost"
                  href={prepared.mailtoUrl}
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span>Email app</span>
                </NewTabLink>
              </div>
            </motion.div>
          ) : (
            <motion.form
              key="contact-form-active"
              className="contact__form"
              onSubmit={handleSubmit}
              onFocusCapture={preloadTurnstileScript}
              noValidate
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
            >
          <h3 className="m-text-3">{CONTACT_DETAILS.formHeading}</h3>

          <AnimatePresence>
            {errorMessage ? (
              <motion.div
                key="contact-alert"
                initial={prefersReducedMotion ? false : { opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
                className="contact__alert"
                role="alert"
              >
                <span>{errorMessage}</span>
                <button
                  type="button"
                  className="contact__alert-dismiss"
                  onClick={() => setErrorMessage(null)}
                  aria-label="Dismiss error"
                >
                  ×
                </button>
              </motion.div>
            ) : null}
          </AnimatePresence>

          {/* 1. Optional Role / Context pills (default: Anonymous / Confidential) */}
          <div className="contact__roles-block">
            <span className="m-field__label">I am a</span>
            <div className="contact__roles" role="group" aria-label="Select your role">
              {USER_ROLES.map((role) => {
                const isActive = selectedRole === role.label;
                return (
                  <button
                    key={role.id}
                    type="button"
                    className={isActive ? "contact__role-pill is-active" : "contact__role-pill"}
                    aria-pressed={isActive}
                    disabled={isBusy}
                    onClick={() => {
                      setSelectedRole(role.label);
                      if (errorMessage) setErrorMessage(null);
                    }}
                  >
                    {role.label}
                  </button>
                );
              })}
            </div>

            <AnimatePresence initial={false}>
              {selectedRole === "Recruiter / Talent" ? (
                <motion.div
                  key="recruiter-note"
                  initial={prefersReducedMotion ? false : { opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                  className="contact__recruiter-note"
                >
                  <span>Looking for direct phone, WhatsApp, or verified live resume?</span>
                  <span className="contact__recruiter-links">
                    <NewTabLink href={SITE_META.resumePortalUrl}>
                      resume.services →
                    </NewTabLink>
                    <NewTabLink href={SITE_META.contactPortalUrl}>
                      contact.services →
                    </NewTabLink>
                  </span>
                </motion.div>
              ) : null}
            </AnimatePresence>

            <div className="contact__legal-note">
              <span>Verified emails receive updates &amp; policy notices (unsubscribe anytime).</span>
              <span className="contact__legal-links">
                <NewTabLink href="/?view=terms">Terms</NewTabLink>
                <span aria-hidden="true">·</span>
                <NewTabLink href="/?view=privacy">Privacy</NewTabLink>
              </span>
            </div>
          </div>

          {/* 2. Core fields (non-forced message length: 1–100 words, anti-gibberish + profanity guards) */}
          <div className="contact__fields">
            <div className="m-field">
              <label htmlFor="contact-name" className="m-field__label">
                Your name
              </label>
              <div className="contact__input-wrap">
                <input
                  id="contact-name"
                  className={
                    touched.name && !nameCheck.isValid
                      ? "m-field__input is-invalid"
                      : "m-field__input"
                  }
                  name="name"
                  type="text"
                  autoComplete="name"
                  placeholder="Your name"
                  value={name}
                  disabled={isBusy}
                  onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
                  onChange={(e) => {
                    const next = e.target.value;
                    setName(next);
                    if (next.trim().length >= 4 && !touched.name) {
                      setTouched((prev) => ({ ...prev, name: true }));
                    }
                    if (errorMessage) setErrorMessage(null);
                  }}
                />
                <AnimatePresence initial={false}>
                  {name.length > 0 && !isBusy ? (
                    <motion.button
                      key="clear-name"
                      type="button"
                      tabIndex={-1}
                      aria-label="Clear name"
                      className="contact__clear-btn"
                      initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 0.48, scale: 1 }}
                      exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.85 }}
                      transition={{ duration: 0.14 }}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setName("");
                        setTouched((prev) => ({ ...prev, name: false }));
                        if (errorMessage) setErrorMessage(null);
                      }}
                    >
                      <X className="h-3 w-3" strokeWidth={2.2} aria-hidden="true" />
                    </motion.button>
                  ) : null}
                </AnimatePresence>
              </div>
              {touched.name && !nameCheck.isValid ? (
                <p className="contact__field-error">{nameCheck.error}</p>
              ) : null}
            </div>

            <div className="m-field">
              <div className="contact__field-head">
                <label htmlFor="contact-email" className="m-field__label">
                  Email
                </label>
                {email.trim().length > 4 && !emailCheck.isValid && emailCheck.suggestion ? (
                  <button
                    type="button"
                    className="contact__typo-btn"
                    onClick={() => {
                      setEmail(emailCheck.suggestion!);
                      if (errorMessage) setErrorMessage(null);
                    }}
                  >
                    Use {emailCheck.suggestion}?
                  </button>
                ) : null}
              </div>
              <div className="contact__input-wrap">
                <input
                  id="contact-email"
                  className={
                    touched.email && !emailCheck.isValid
                      ? "m-field__input is-invalid"
                      : "m-field__input"
                  }
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@domain.com"
                  value={email}
                  disabled={isBusy}
                  onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                  onChange={(e) => {
                    const next = e.target.value;
                    setEmail(next);
                    if (next.trim().length >= 5 && !touched.email) {
                      setTouched((prev) => ({ ...prev, email: true }));
                    }
                    if (errorMessage) setErrorMessage(null);
                  }}
                />
                <AnimatePresence initial={false}>
                  {email.length > 0 && !isBusy ? (
                    <motion.button
                      key="clear-email"
                      type="button"
                      tabIndex={-1}
                      aria-label="Clear email"
                      className="contact__clear-btn"
                      initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 0.48, scale: 1 }}
                      exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.85 }}
                      transition={{ duration: 0.14 }}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setEmail("");
                        setTouched((prev) => ({ ...prev, email: false }));
                        if (errorMessage) setErrorMessage(null);
                      }}
                    >
                      <X className="h-3 w-3" strokeWidth={2.2} aria-hidden="true" />
                    </motion.button>
                  ) : null}
                </AnimatePresence>
              </div>
              {touched.email && !emailCheck.isValid ? (
                <p className="contact__field-error">{emailCheck.error}</p>
              ) : null}
            </div>

            <div className="m-field" style={{ gridColumn: "1 / -1" }}>
              <div className="contact__field-head">
                <label htmlFor="contact-brief" className="m-field__label">
                  Message
                </label>
                <span
                  className={
                    wordCount > MESSAGE_MAX_WORDS
                      ? "contact__field-meta is-error"
                      : wordCount >= MESSAGE_MAX_WORDS - 10 && wordCount > 0
                        ? "contact__field-meta is-warn"
                        : "contact__field-meta"
                  }
                >
                  {wordCount === 0
                    ? `Up to ${MESSAGE_MAX_WORDS} words`
                    : wordCount > MESSAGE_MAX_WORDS
                      ? `${wordCount} / ${MESSAGE_MAX_WORDS} words · too long`
                      : wordCount >= MESSAGE_MAX_WORDS - 10
                        ? `${wordCount} / ${MESSAGE_MAX_WORDS} words · almost full`
                        : `${wordCount} / ${MESSAGE_MAX_WORDS} words`}
                </span>
              </div>
              <div className="contact__input-wrap contact__input-wrap--textarea">
                <textarea
                  ref={briefTextareaRef}
                  id="contact-brief"
                  rows={1}
                  className={
                    touched.brief && !briefCheck.isValid
                      ? "m-field__input contact__textarea is-invalid"
                      : "m-field__input contact__textarea"
                  }
                  name="brief"
                  maxLength={MESSAGE_MAX_CHARS}
                  placeholder={messagePlaceholder}
                  value={brief}
                  disabled={isBusy}
                  onBlur={() => setTouched((prev) => ({ ...prev, brief: true }))}
                  onChange={(e) => {
                    const next = e.target.value;
                    setBrief(next);
                    if (next.trim().length >= 5 && !touched.brief) {
                      setTouched((prev) => ({ ...prev, brief: true }));
                    }
                    if (errorMessage) setErrorMessage(null);
                  }}
                />
                <AnimatePresence initial={false}>
                  {brief.length > 0 && !isBusy ? (
                    <motion.button
                      key="clear-brief"
                      type="button"
                      tabIndex={-1}
                      aria-label="Clear message"
                      className="contact__clear-btn contact__clear-btn--textarea"
                      initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 0.48, scale: 1 }}
                      exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.85 }}
                      transition={{ duration: 0.14 }}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setBrief("");
                        setTouched((prev) => ({ ...prev, brief: false }));
                        if (errorMessage) setErrorMessage(null);
                      }}
                    >
                      <X className="h-3 w-3" strokeWidth={2.2} aria-hidden="true" />
                    </motion.button>
                  ) : null}
                </AnimatePresence>
              </div>
              {touched.brief && !briefCheck.isValid ? (
                <p className="contact__field-error">{briefCheck.error}</p>
              ) : null}
            </div>
          </div>

          {/* 3. Dynamic 65px slot: Readiness strip (idle) <-> Turnstile widget (on submit) */}
          <div className="contact__captcha">
            <div className="contact__captcha-head">
              <span className="m-field__label">{captchaHeadTitle}</span>
              <span className="contact__captcha-state">
                {inquiryPhase === "error" ? (
                  <button
                    type="button"
                    className="contact__retry-btn"
                    onClick={handleRetryVerification}
                  >
                    Retry check
                  </button>
                ) : (
                  captchaStateLabel
                )}
              </span>
            </div>

            <div className="relative h-[65px] w-full">
              <AnimatePresence mode="wait" initial={false}>
                {showTurnstileSlot ? (
                  <motion.div
                    key="turnstile-active"
                    className="relative h-[65px] w-full"
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                  >
                    {!scriptLoaded && inquiryPhase === "verifying" ? (
                      <div
                        role="status"
                        aria-live="polite"
                        className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center gap-2.5 rounded-[8px] border border-[rgba(236,230,216,0.12)] bg-[#232323]"
                      >
                        <span className="h-4 w-4 animate-[spin_0.6s_linear_infinite] rounded-full border-2 border-[#ff4d1f] border-b-transparent" />
                        <span className="font-mono text-[11px] uppercase tracking-[0.04em] text-[#a7a194]">
                          Loading security check...
                        </span>
                      </div>
                    ) : null}
                    <div ref={attachCaptchaContainer} className="contact__captcha-widget" />
                  </motion.div>
                ) : (
                  <motion.div
                    key="turnstile-idle"
                    className="contact__captcha-idle"
                    initial={prefersReducedMotion ? false : { opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: 4 }}
                    transition={{ duration: 0.18 }}
                  >
                    <div className="contact__captcha-idle-row">
                      <div className="contact__ready-pills" aria-label="Form completion status">
                        {readinessItems.map((item) => (
                          <span
                            key={item.id}
                            className={
                              item.done
                                ? "contact__ready-pill is-done"
                                : "contact__ready-pill"
                            }
                          >
                            <span className="contact__ready-dot" aria-hidden="true" />
                            <span>{item.label}</span>
                          </span>
                        ))}
                      </div>
                      <span className="contact__captcha-hint">
                        {completedCount === readinessItems.length
                          ? "Verifies on submit"
                          : "Cloudflare on send"}
                      </span>
                    </div>
                    <div className="contact__progress-track" aria-hidden="true">
                      <motion.div
                        className={
                          completedCount === readinessItems.length
                            ? "contact__progress-fill is-complete"
                            : "contact__progress-fill"
                        }
                        initial={false}
                        animate={{ scaleX: progressRatio }}
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { type: "spring", stiffness: 280, damping: 28 }
                        }
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <motion.button
            className={isBusy ? "m-btn contact__submit is-busy" : "m-btn contact__submit"}
            type="submit"
            disabled={isSubmitDisabled}
            aria-disabled={isSubmitDisabled}
            whileTap={prefersReducedMotion || isSubmitDisabled ? undefined : { scale: 0.975 }}
            transition={{ type: "spring", stiffness: 360, damping: 24 }}
          >
            {isBusy && !prefersReducedMotion ? (
              <span className="contact__submit-shimmer" aria-hidden="true" />
            ) : null}
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={isSubmitDisabled && !isBusy ? "locked" : inquiryPhase}
                className="m-btn__label"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
              >
                {inquiryPhase === "verifying"
                  ? "Verifying..."
                  : inquiryPhase === "sending"
                    ? "Sending inquiry..."
                    : inquiryPhase === "error"
                      ? "Retry verification"
                      : "Send inquiry"}
              </motion.span>
            </AnimatePresence>
            <span className="m-btn__mark" aria-hidden="true">
              {isBusy ? (
                <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#ece6d8]/30 border-t-[#ff4d1f]" />
              ) : isSubmitDisabled ? (
                <Lock className="h-3.5 w-3.5" strokeWidth={2.2} />
              ) : (
                <svg viewBox="0 0 16 16">
                  <path d="M4 12 12 4M5.5 4H12v6.5" />
                </svg>
              )}
            </span>
            {isBusy ? (
              <motion.span
                className="contact__submit-beam"
                aria-hidden="true"
                initial={{ scaleX: 0.12 }}
                animate={{ scaleX: inquiryPhase === "sending" ? 0.85 : 0.42 }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 120, damping: 22 }
                }
              />
            ) : null}
          </motion.button>
            </motion.form>
          )}
        </AnimatePresence>
        </div>

        <motion.aside
          className="contact__info"
          data-mobile-hidden={mobilePanel !== "info" ? "true" : undefined}
          onPointerEnter={(event) => {
            if (prefersReducedMotion) return;
            infoRectRef.current = event.currentTarget.getBoundingClientRect();
          }}
          onPointerMove={(event) => {
            if (prefersReducedMotion) return;
            const rect = infoRectRef.current ?? event.currentTarget.getBoundingClientRect();
            infoRectRef.current = rect;
            mouseX.set(event.clientX - rect.left);
            mouseY.set(event.clientY - rect.top);
          }}
          onPointerDown={(event) => {
            if (prefersReducedMotion) return;
            const rect = event.currentTarget.getBoundingClientRect();
            infoRectRef.current = rect;
            mouseX.set(event.clientX - rect.left);
            mouseY.set(event.clientY - rect.top);
          }}
          onPointerUp={() => {
            infoRectRef.current = null;
            mouseX.set(-999);
            mouseY.set(-999);
          }}
          onPointerCancel={() => {
            infoRectRef.current = null;
            mouseX.set(-999);
            mouseY.set(-999);
          }}
          onPointerLeave={() => {
            infoRectRef.current = null;
            mouseX.set(-999);
            mouseY.set(-999);
          }}
        >
          <motion.span
            className="contact__info-spotlight"
            aria-hidden="true"
            style={{ background: infoSpotlight }}
          />

          <div className="contact__info-group">
            <p className="m-text-4 contact__label">Direct Email</p>
            <div className="contact__email-list">
              {CONTACT_DETAILS.emails.map((item) => (
                <div key={item.label} className="contact__email-row">
                  <NewTabLink className="m-link" href={item.href}>
                    {item.label}
                  </NewTabLink>
                  <button
                    type="button"
                    className="contact__copy-pill"
                    onClick={() => handleCopyEmail(item.label)}
                    aria-label={`Copy ${item.label}`}
                  >
                    {copiedEmail === item.label ? "Copied" : "Copy"}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="contact__info-group">
            <p className="m-text-4 contact__label">Ecosystem &amp; Links</p>
            <div className="contact__portals-grid">
              {CONTACT_DETAILS.portals.map((portal) => (
                <NewTabLink
                  key={portal.label}
                  className="contact__portal-card"
                  href={portal.href}
                >
                  <span className="contact__portal-title">{portal.label}</span>
                  <span className="contact__portal-sub">{portal.sub}</span>
                </NewTabLink>
              ))}
            </div>
            <NewTabLink
              className="contact__portal-card contact__portal-card--wide"
              href={SITE_META.supportCoffeeUrl}
            >
              <span className="contact__portal-wide-copy">
                <span className="contact__portal-title">Support open-source</span>
                <span className="contact__portal-note">
                  Optional · helps cover hosting for free desktop apps
                </span>
              </span>
              <span className="contact__portal-wide-meta">
                <span>coffee.patilgaurav.cv</span>
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M4 12 12 4M5.5 4H12v6.5" />
                </svg>
              </span>
            </NewTabLink>
          </div>

          <div className="contact__info-group">
            <div className="contact__avail-head">
              <p className="m-text-4 contact__label">Weekly Availability</p>
              <span className="contact__avail-badge">
                <span className="contact__avail-dot" aria-hidden="true" />
                Weekends Open
              </span>
            </div>
            <div className="contact__week-grid" aria-label="Weekly schedule">
              {CONTACT_DETAILS.weekSchedule.map((item) => (
                <div
                  key={item.day}
                  className={item.open ? "contact__day is-open" : "contact__day"}
                >
                  <span>{item.day}</span>
                </div>
              ))}
            </div>
          </div>
        </motion.aside>
      </div>
    </section>
  );
}
