"use client";

import { AnimatePresence, motion } from "motion/react";
import { Loader2 } from "lucide-react";

export function GlassLoader({
  open,
  label = "Loading...",
}: {
  open: boolean;
  label?: string;
}) {
  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="gn-glass-loader"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[var(--bg)]/55 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="inline-flex items-center gap-2.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-elevated)]/90 px-4 py-3 shadow-lg backdrop-blur-lg"
          >
            <Loader2 className="h-4 w-4 animate-spin text-[var(--fg)]" />
            <span className="text-xs font-medium tracking-tight text-[var(--fg)]">
              {label}
            </span>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
