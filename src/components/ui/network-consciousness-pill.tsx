"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Wifi, WifiOff } from "lucide-react";

type NetNoticeState = "hidden" | "offline" | "reconnected";

/**
 * Quiet, zero-noise offline notice.
 * - Completely invisible during normal browsing and same-tab checkpoint restores.
 * - Appears only when connectivity drops ("OFFLINE — CHECKPOINT SAVED") and flashes
 *   briefly ("BACK ONLINE") when connectivity returns.
 */
export function NetworkConsciousnessPill() {
  const prefersReducedMotion = useReducedMotion();
  const [notice, setNotice] = useState<NetNoticeState>("hidden");
  const reconnectTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const clearReconnectTimer = () => {
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
    };

    const handleOffline = () => {
      clearReconnectTimer();
      setNotice("offline");
    };

    const handleOnline = () => {
      clearReconnectTimer();
      setNotice("reconnected");
      reconnectTimerRef.current = window.setTimeout(() => {
        reconnectTimerRef.current = null;
        setNotice("hidden");
      }, 2200);
    };

    // Only surface initial state if the browser is genuinely offline at mount
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      const id = window.setTimeout(handleOffline, 0);
      window.addEventListener("offline", handleOffline);
      window.addEventListener("online", handleOnline);
      return () => {
        window.clearTimeout(id);
        clearReconnectTimer();
        window.removeEventListener("offline", handleOffline);
        window.removeEventListener("online", handleOnline);
      };
    }

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    return () => {
      clearReconnectTimer();
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, []);

  const isOffline = notice === "offline";

  return (
    <AnimatePresence>
      {notice !== "hidden" ? (
        <motion.div
          key={notice}
          role="status"
          aria-live="polite"
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.96 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none fixed inset-x-0 bottom-0 z-[95] flex justify-center px-4 pb-[max(16px,env(safe-area-inset-bottom,0px))]"
        >
          <span
            className={
              isOffline
                ? "inline-flex min-h-[36px] items-center gap-2 rounded-full border border-amber-500/35 bg-[#161513]/95 px-3.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-amber-200 shadow-[0_8px_28px_rgba(0,0,0,0.45)] backdrop-blur-md sm:text-[11px]"
                : "inline-flex min-h-[36px] items-center gap-2 rounded-full border border-emerald-500/35 bg-[#161513]/95 px-3.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-emerald-300 shadow-[0_8px_28px_rgba(0,0,0,0.45)] backdrop-blur-md sm:text-[11px]"
            }
          >
            {isOffline ? (
              <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
            ) : (
              <Wifi className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
            )}
            <span>{isOffline ? "Offline — Checkpoint saved" : "Back online"}</span>
          </span>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
