"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  IoCheckmarkOutline,
  IoCopyOutline,
  IoLockClosedOutline,
  IoMoonOutline,
  IoPrintOutline,
  IoSunnyOutline,
} from "react-icons/io5";
import { ResumeGateModal } from "@/components/resume/ResumeGateModal";
import { ResumePaperView } from "@/components/resume/ResumePaperView";
import { ResumeSuspendedView } from "@/components/resume/ResumeSuspendedView";
import { DEFAULT_RESUME_DATA, RESUME_SESSION_TTL_MINUTES } from "@/lib/resume/constants";
import { useTheme } from "@/lib/theme";
import type { ResumeData } from "@/types/resume";

const AUTO_LOGOUT_MS = RESUME_SESSION_TTL_MINUTES * 60 * 1000; // 30 minutes

export default function ResumePage() {
  const { setTheme } = useTheme();
  // Always open /resume in default Dark theme; user can toggle Light/Dark live anytime.
  const [localTheme, setLocalTheme] = useState<"dark" | "light">("dark");
  const isDark = localTheme === "dark";

  const handleToggleTheme = useCallback(() => {
    const next = localTheme === "dark" ? "light" : "dark";
    setLocalTheme(next);
    setTheme(next);
    if (typeof document !== "undefined") {
      const el = document.documentElement;
      el.classList.remove("light", "dark");
      el.classList.add(next);
      el.style.colorScheme = next;
      el.style.backgroundColor = next === "dark" ? "#141414" : "#EAE4D7";
    }
  }, [localTheme, setTheme]);

  useEffect(() => {
    if (typeof document !== "undefined") {
      const el = document.documentElement;
      el.classList.remove("light");
      el.classList.add("dark");
      el.style.colorScheme = "dark";
      el.style.backgroundColor = "#141414";
    }
  }, []);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [portalStatus, setPortalStatus] = useState<"active" | "suspended" | "hired">("active");
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [resumeData, setResumeData] = useState<ResumeData>(DEFAULT_RESUME_DATA);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(RESUME_SESSION_TTL_MINUTES * 60);

  const expiresAtRef = useRef<number | null>(null);
  const logoutTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastActivityRef = useRef<number>(0);

  useEffect(() => {
    lastActivityRef.current = Date.now();
  }, []);

  // Invalidate session, purge verified data from memory, and re-lock
  const handleLogout = useCallback(async (isExpired = true) => {
    // 1. Purge data from local memory immediately (Anti-Tamper & Anti-Abuse)
    setResumeData(DEFAULT_RESUME_DATA);
    setIsUnlocked(false);
    if (isExpired) {
      setSessionExpired(true);
    }
    expiresAtRef.current = null;

    if (logoutTimerRef.current) {
      clearTimeout(logoutTimerRef.current);
      logoutTimerRef.current = null;
    }

    if (typeof window !== "undefined") {
      try {
        sessionStorage.removeItem("resume_tab_token");
        sessionStorage.removeItem("resume_tab_lifecycle_state");
        sessionStorage.removeItem("resume_tab_unloaded_at");
        localStorage.removeItem("resume_cookie_hint");
      } catch {}
    }

    console.warn(
      `%c[Security Policy] Resume session expired (${RESUME_SESSION_TTL_MINUTES}-minute anti-abuse / anti-tamper window). In-memory verified data purged.`,
      "color: #DC2626; font-size: 12px; font-weight: bold; background: #FEF2F2; padding: 4px 8px; border-radius: 4px;"
    );

    // 2. Invalidate server cookie
    try {
      await fetch("/api/resume/auth/logout", { method: "POST" });
    } catch {
      // Best-effort network cleanup
    }
  }, []);

  // Schedule automatic logout when session expires
  const scheduleLogoutTimer = useCallback((expiresAtTimestamp: number) => {
    if (logoutTimerRef.current) {
      clearTimeout(logoutTimerRef.current);
      logoutTimerRef.current = null;
    }
    expiresAtRef.current = expiresAtTimestamp;

    const msUntilExpiry = Math.max(0, expiresAtTimestamp - Date.now());
    if (msUntilExpiry <= 0) {
      handleLogout(true);
      return;
    }

    logoutTimerRef.current = setTimeout(() => {
      handleLogout(true);
    }, msUntilExpiry);
  }, [handleLogout]);

  // Fetch verified resume data from server only AFTER successful session verification
  const loadVerifiedResumeData = useCallback(async (unlockImmediately = true): Promise<boolean> => {
    try {
      const tabToken = typeof window !== "undefined" ? sessionStorage.getItem("resume_tab_token") : null;
      const res = await fetch("/api/resume/data", {
        headers: tabToken ? { "x-resume-tab-token": tabToken } : {},
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setResumeData(json.data);
          if (unlockImmediately) {
            setIsUnlocked(true);
          }
          setSessionExpired(false);
          return true;
        }
      } else if (res.status === 403) {
        // Portal has been suspended or candidate marked as hired
        const json = await res.json().catch(() => ({}));
        if (json.status === "suspended" || json.status === "hired") {
          setPortalStatus(json.status);
          setStatusMessage(json.statusMessage || "");
          handleLogout(false);
          return false;
        }
      } else if (res.status === 401) {
        // Server rejected session token (expired or invalid)
        handleLogout(true);
        return false;
      }
    } catch (err) {
      console.warn("Failed to load verified resume data:", err);
    }
    return false;
  }, [handleLogout]);

  // 1. Check portal availability status & existing session on mount
  useEffect(() => {
    let isMounted = true;

    // Track tab unload lifecycle
    const handleBeforeUnload = () => {
      try {
        sessionStorage.setItem("resume_tab_lifecycle_state", "unloaded");
        sessionStorage.setItem("resume_tab_unloaded_at", Date.now().toString());
      } catch {}
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("pagehide", handleBeforeUnload);

    async function checkPortalAndSession() {
      try {
        // 1. Fast availability check (Cache-optimized for Vercel free quota)
        const statusRes = await fetch("/api/resume/status");
        if (statusRes.ok) {
          const statusJson = await statusRes.json().catch(() => ({ status: "active" }));
          if (statusJson.status === "suspended" || statusJson.status === "hired") {
            if (isMounted) {
              setPortalStatus(statusJson.status);
              setStatusMessage(statusJson.statusMessage || "");
              setIsCheckingAuth(false);
              return; // Do not check session or show gatekeeper if portal is suspended/hired
            }
          }
        }

        // 2. Strict Tab Lifecycle & Privacy Policy:
        // A resume session is isolated strictly to the active tab lifecycle.
        // If the tab was closed and newly opened, or if no valid tab token exists in this tab,
        // we REQUIRE an OTP challenge again to guarantee candidate privacy.
        let hasValidTabSession = false;
        let tabToken: string | null = null;
        try {
          tabToken = sessionStorage.getItem("resume_tab_token");
          const lifecycleState = sessionStorage.getItem("resume_tab_lifecycle_state");

          let isReload = false;
          if (typeof performance !== "undefined") {
            const navEntries = performance.getEntriesByType("navigation");
            if (navEntries.length > 0) {
              isReload = (navEntries[0] as PerformanceNavigationTiming).type === "reload";
            } else if ((performance as unknown as { navigation?: { type: number } }).navigation) {
              isReload = (performance as unknown as { navigation: { type: number } }).navigation.type === 1;
            }
          }

          if (tabToken && (!lifecycleState || lifecycleState !== "unloaded" || isReload)) {
            hasValidTabSession = true;
            sessionStorage.setItem("resume_tab_lifecycle_state", "active");
          } else {
            // Tab was closed, restored, or no tab token exists -> Purge immediately
            sessionStorage.removeItem("resume_tab_token");
            sessionStorage.removeItem("resume_tab_lifecycle_state");
          }
        } catch {
          hasValidTabSession = false;
        }

        if (!hasValidTabSession || !tabToken) {
          // Tab was closed or not authenticated in this tab.
          // Only invoke server logout cleanup if a resume cookie hint exists in this browser.
          let hadResumeCookieHint = false;
          try {
            hadResumeCookieHint = localStorage.getItem("resume_cookie_hint") === "1";
            if (hadResumeCookieHint) {
              localStorage.removeItem("resume_cookie_hint");
            }
          } catch {}
          if (hadResumeCookieHint) {
            fetch("/api/resume/auth/logout", { method: "POST" }).catch(() => {});
          }
          if (isMounted) {
            setIsCheckingAuth(false);
          }
          return;
        }

        try {
          localStorage.setItem("resume_cookie_hint", "1");
        } catch {}

        // 3. Tab session is present (page reload within active session)
        // Verify with server using tab token header
        const res = await fetch("/api/resume/auth/session", {
          headers: { "x-resume-tab-token": tabToken },
        });

        if (res.ok) {
          const json = await res.json().catch(() => ({}));
          if (json.authenticated && isMounted) {
            const expiresAt = json.session?.expiresAt || (Date.now() + AUTO_LOGOUT_MS);
            if (Date.now() >= expiresAt) {
              handleLogout(true);
            } else {
              const loaded = await loadVerifiedResumeData();
              if (loaded && isMounted) {
                scheduleLogoutTimer(expiresAt);
              }
            }
          } else {
            handleLogout(false);
          }
        } else {
          handleLogout(false);
        }
      } catch {
        // Not authenticated
      } finally {
        if (isMounted) {
          setIsCheckingAuth(false);
        }
      }
    }

    checkPortalAndSession();

    // DevTools console notice for developers inspecting the page
    console.log(
      "%c👀 Nice try, get a life noob 😂",
      "color: #7C3AED; font-size: 20px; font-weight: bold; background: #F5F3FF; padding: 6px 12px; border: 2px solid #7C3AED; border-radius: 6px;"
    );
    console.log(
      "%cLooking for unblurred resume data in DevTools? The verified data is secured via server session authentication. Enter your email to view the resume! 🚀",
      "font-size: 12px; color: #64748B;"
    );

    return () => {
      isMounted = false;
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("pagehide", handleBeforeUnload);
      if (logoutTimerRef.current) {
        clearTimeout(logoutTimerRef.current);
      }
    };
  }, [loadVerifiedResumeData, scheduleLogoutTimer, handleLogout]);

  // 2. Anti-tamper & Inactivity Watchdog: Detects tab refocus, clock changes, or inactivity
  useEffect(() => {
    if (!isUnlocked || portalStatus !== "active") return;

    // Track user interaction for 30-min idle timeout
    const updateActivity = () => {
      lastActivityRef.current = Date.now();
    };

    const activityEvents = ["mousemove", "keydown", "scroll", "touchstart", "click"];
    activityEvents.forEach((ev) => window.addEventListener(ev, updateActivity, { passive: true }));

    // Periodic heartbeat every 1 second to update live countdown badge & enforce expiry
    const updateRemaining = () => {
      const now = Date.now();
      const secsLeft =
        expiresAtRef.current !== null
          ? Math.max(0, Math.floor((expiresAtRef.current - now) / 1000))
          : Math.max(0, Math.floor((AUTO_LOGOUT_MS - (now - lastActivityRef.current)) / 1000));
      setRemainingSeconds(secsLeft);
      const isPastExpiresAt = expiresAtRef.current !== null && now >= expiresAtRef.current;
      const isInactive = now - lastActivityRef.current >= AUTO_LOGOUT_MS;
      if (isPastExpiresAt || isInactive) {
        handleLogout(true);
      }
    };
    updateRemaining();
    const interval = setInterval(updateRemaining, 1000);

    // Anti-tamper: Immediately verify when user switches back to this tab
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        const now = Date.now();
        if (expiresAtRef.current !== null && now >= expiresAtRef.current) {
          handleLogout(true);
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      activityEvents.forEach((ev) => window.removeEventListener(ev, updateActivity));
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [isUnlocked, portalStatus, handleLogout]);

  // Handle successful OTP verification: fade out the gate background & slowly reveal the resume directly
  const handleVerified = async () => {
    setSessionExpired(false);
    const loaded = await loadVerifiedResumeData(true);
    if (loaded) {
      const newExpiresAt = Date.now() + AUTO_LOGOUT_MS;
      scheduleLogoutTimer(newExpiresAt);
    }
  };

  // If candidate is hired or portal is suspended
  if (portalStatus === "suspended" || portalStatus === "hired") {
    return (
      <main
        className={`relative w-full min-h-screen flex flex-col items-center justify-center transition-colors duration-300 ${
          isDark ? "bg-[#141414] text-[#ECE6D8]" : "bg-[#EAE4D7] text-[#161616]"
        }`}
      >
        <div
          className={`absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[250px] blur-[120px] rounded-full pointer-events-none ${
            isDark ? "bg-[#FF4D1F]/8" : "bg-[#FF4D1F]/10"
          }`}
        />
        <ResumeSuspendedView status={portalStatus} statusMessage={statusMessage} />
      </main>
    );
  }

  return (
    <main
      style={{ colorScheme: isDark ? "dark" : "light" }}
      className={`relative w-full min-h-screen flex flex-col items-center justify-start overflow-x-hidden transition-colors duration-300 ${
        isDark ? "bg-[#141414] text-[#ECE6D8]" : "bg-[#EAE4D7] text-[#161616]"
      }`}
    >
      {/* 
        ========================================================================
        [DEV SECURITY NOTICE]
        Nice try, get a life noob 😂
        Looking for resume data in DevTools CSS or inspecting DOM elements?
        Session authentication is strictly enforced on the server.
        Just enter your email to view the resume properly!
        ========================================================================
      */}

      {/* Subtle warm ambient glow matching main portfolio */}
      <div
        className={`absolute top-0 left-1/2 -translate-x-1/2 w-[780px] h-[340px] blur-[140px] rounded-full pointer-events-none ${
          isDark ? "bg-[#FF4D1F]/[0.06]" : "bg-[#FF4D1F]/[0.07]"
        }`}
      />

      {/* Minimal Floating Recruiter Utility Toolbar (visible when unlocked; hidden when printing) */}
      {isUnlocked && (() => {
        const mins = Math.floor(remainingSeconds / 60);
        const secs = remainingSeconds % 60;
        const formattedCountdown = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
        const toolbarSurface = isDark
          ? "bg-[#1C1C1C]/88 border-[rgba(236,230,216,0.12)] text-[#ECE6D8] shadow-[0_12px_36px_-10px_rgba(0,0,0,0.6)]"
          : "bg-[#F7F4EC]/92 border-[rgba(20,20,20,0.1)] text-[#161616] shadow-[0_12px_32px_-12px_rgba(20,20,20,0.16)]";
        const toolBtn = isDark
          ? "text-[#C7C1B4] hover:text-[#ECE6D8] hover:bg-[rgba(236,230,216,0.08)]"
          : "text-[#4D4841] hover:text-[#161616] hover:bg-[rgba(20,20,20,0.06)]";

        const handleCopyEmail = async () => {
          const emailAddr = resumeData.basics?.email || "gaurav@gauravpatil.site";
          try {
            await navigator.clipboard.writeText(emailAddr);
            setCopiedEmail(true);
            setTimeout(() => setCopiedEmail(false), 2000);
          } catch {
            // ignore
          }
        };

        return (
          <div className="print:hidden sticky top-3 z-40 w-full px-2 xs:px-3 sm:px-5 md:px-6 pt-3">
            <div
              className={`mx-auto w-full max-w-[980px] flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3 sm:px-4 py-2 backdrop-blur-xl transition-colors duration-300 ${toolbarSurface}`}
            >
              {/* Left: Verified status + live session timer */}
              <div className="flex items-center gap-2 min-w-0 pl-1">
                <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
                <span className="text-[11px] font-semibold tracking-tight truncate">
                  Verified Resume
                </span>
                <span
                  className={`hidden xs:inline-flex font-mono text-[10px] tabular-nums px-1.5 py-0.5 rounded-full border ${
                    isDark
                      ? "border-[rgba(236,230,216,0.12)] text-[#948E82]"
                      : "border-[rgba(20,20,20,0.1)] text-[#6B665D]"
                  }`}
                  title="Session auto-locks after 30 minutes for candidate privacy"
                >
                  {formattedCountdown}
                </span>
              </div>

              {/* Right: Compact utility actions */}
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${toolBtn}`}
                  title="Copy email address"
                >
                  {copiedEmail ? (
                    <>
                      <IoCheckmarkOutline className="w-3.5 h-3.5 text-emerald-500" />
                      <span className="hidden sm:inline">Copied</span>
                    </>
                  ) : (
                    <>
                      <IoCopyOutline className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Email</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${toolBtn}`}
                  title="Print or Save as PDF"
                >
                  <IoPrintOutline className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">PDF</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleTheme}
                  aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
                  title={isDark ? "Switch to warm light theme" : "Switch to dark theme"}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${toolBtn}`}
                >
                  {isDark ? (
                    <IoSunnyOutline className="w-3.5 h-3.5 text-[#FF4D1F]" />
                  ) : (
                    <IoMoonOutline className="w-3.5 h-3.5 text-[#E03E14]" />
                  )}
                  <span className="hidden sm:inline">{isDark ? "Light" : "Dark"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleLogout(false)}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    isDark
                      ? "text-[#FF4D1F] hover:bg-[#FF4D1F]/12"
                      : "text-[#D13710] hover:bg-[#FF4D1F]/10"
                  }`}
                  title="Lock session and sign out"
                >
                  <IoLockClosedOutline className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Lock</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Real-Life Paper View: Shows authentic resume blurred behind gate */}
      <div className="w-full flex-1 flex flex-col items-center z-10">
        <ResumePaperView data={resumeData} isUnlocked={isUnlocked} isDark={isDark} />
      </div>

      {/* Middle Gatekeeper Modal (Fades out smoothly on unlock to reveal the resume) */}
      <ResumeGateModal
        isOpen={!isUnlocked && !isCheckingAuth}
        onVerified={handleVerified}
        sessionExpired={sessionExpired}
        isDarkOverride={isDark}
        onToggleThemeOverride={handleToggleTheme}
      />
    </main>
  );
}
