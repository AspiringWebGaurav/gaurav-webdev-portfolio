"use client";

import { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, Lock, X } from "lucide-react";

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

export function AboutGnModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const reduced = useReducedMotion() ?? false;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-[90] flex items-end justify-center p-3 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gn-about-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/72 backdrop-blur-md"
          />

          {/* Modal Surface (left-aligned, hairline dividers matching gauravpatil.site legal docs) */}
          <motion.div
            initial={
              reduced
                ? { opacity: 0 }
                : { opacity: 0, y: 18, scale: 0.97 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              reduced
                ? { opacity: 0 }
                : { opacity: 0, y: 12, scale: 0.98 }
            }
            transition={{
              duration: reduced ? 0 : 0.26,
              ease: EASE_OUT_EXPO,
            }}
            className="relative z-10 w-full max-w-lg max-h-[88dvh] overflow-y-auto overscroll-contain rounded-2xl border border-white/15 bg-[#0a0a10]/94 p-4 text-left text-zinc-200 shadow-[0_24px_80px_rgba(0,0,0,0.75)] backdrop-blur-xl sm:p-6"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-2.5 border-b border-white/10 pb-3 sm:gap-3 sm:pb-4">
              <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-xs font-semibold text-[#09090b] shadow-sm sm:h-9 sm:w-9">
                  GN
                </div>
                <div className="min-w-0">
                  <h2
                    id="gn-about-title"
                    className="text-sm font-semibold tracking-tight text-white sm:text-base"
                  >
                    About GN Console
                  </h2>
                  <p className="text-[10.5px] text-zinc-400 sm:text-[11px]">
                    Gaurav Newsletter · Private dispatch
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="-mr-2 -mt-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:h-9 sm:w-9"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Problem & Solution Sections (privacy-safe — zero internal tech/auth exposed) */}
            <div className="divide-y divide-white/10 text-xs leading-relaxed">
              <section className="py-3 sm:py-4">
                <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">
                  01 · The problem
                </div>
                <p className="mt-1.5 text-zinc-200/90">
                  Sharing product releases and notes across scattered platforms
                  often means noisy email tools, hidden tracking pixels, bloated
                  templates, and fragmented reader lists.
                </p>
              </section>

              <section className="py-3 sm:py-4">
                <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">
                  02 · The solution
                </div>
                <p className="mt-1.5 text-zinc-200/90">
                  GN is a quiet, single-owner dispatch console crafted by Gaurav
                  Patil. It sends clean, lightweight updates directly to readers
                  who opted in — with zero ads, zero trackers, and one-click
                  unsubscribe inside every issue.
                </p>
              </section>

              <section className="py-3 sm:py-4">
                <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-zinc-400">
                  <Lock className="h-3 w-3" />
                  <span>03 · Private access</span>
                </div>
                <p className="mt-1.5 text-zinc-300/90">
                  This sign-in screen is reserved strictly for the console
                  owner. Public projects, updates, and policies live on the main
                  portfolio.
                </p>
              </section>
            </div>

            {/* Footer Brand Links (all open in new tab) */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-[11px] sm:pt-4">
              <a
                href="https://gauravpatil.site"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-white px-3.5 font-medium text-[#09090b] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 sm:min-h-9"
              >
                <span>Visit gauravpatil.site</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>

              <div className="flex items-center gap-1 text-zinc-300">
                <a
                  href="/terms"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center rounded-lg px-2 underline decoration-dotted underline-offset-4 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:min-h-9"
                >
                  Terms
                </a>
                <a
                  href="/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center rounded-lg px-2 underline decoration-dotted underline-offset-4 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:min-h-9"
                >
                  Privacy
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
