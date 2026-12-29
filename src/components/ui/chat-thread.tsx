"use client";

import type { ChangeEvent, KeyboardEvent, ReactNode, RefObject } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUp, Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const THREAD_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export interface ChatThreadMessageProps {
  role: "assistant" | "user";
  avatarText?: string;
  timestamp?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

/**
 * Interactive Chat Thread message bubble reproducing the 21st.dev motion beats:
 * - bubble: scale 0.9 -> 1
 * - column: y rising from below (12 -> 0)
 * Styled natively in proto's obsidian (#141414 / #1a1917), cream (#ece6d8), and vermilion (#ff4d1f) palette.
 */
export function ChatThreadMessage({
  role,
  avatarText,
  timestamp,
  children,
  footer,
  className,
}: ChatThreadMessageProps) {
  const prefersReducedMotion = useReducedMotion();
  const isUser = role === "user";

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.28, ease: THREAD_EASE }}
      className={cn("flex flex-col gap-1.5 min-w-0", className)}
    >
      <div className={cn("flex items-start gap-2.5", isUser ? "flex-row-reverse" : "flex-row")}>
        {avatarText ? (
          <div
            aria-hidden="true"
            className={cn(
              "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold sm:h-8 sm:w-8 sm:text-xs",
              isUser ? "bg-[#ff4d1f] text-[#141414]" : "bg-[#ece6d8] text-[#141414]"
            )}
          >
            {avatarText}
          </div>
        ) : null}

        <div
          className={cn(
            "min-w-0 max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[14px] leading-relaxed sm:px-4 sm:py-3 sm:text-[13.5px]",
            isUser
              ? "rounded-tr-xs bg-[#ff4d1f] font-medium text-[#141414]"
              : "rounded-tl-xs border border-[#2c2a27] bg-[#1a1917] text-[#ece6d8]"
          )}
        >
          <div className="whitespace-pre-wrap break-words">{children}</div>
          {timestamp ? (
            <div
              className={cn(
                "mt-1.5 text-right font-mono text-[10px]",
                isUser ? "text-[#141414]/70" : "text-[#a7a194]"
              )}
            >
              {timestamp}
            </div>
          ) : null}
        </div>
      </div>

      {footer}
    </motion.div>
  );
}

export interface ChatThreadStatusCardProps {
  label: string;
  done: boolean;
  runningLabel?: string;
  doneLabel?: string;
  progress?: number;
  className?: string;
}

/**
 * Compact inline status/action card for real chat activity (e.g. routing/delivery state).
 * Uses a smooth linear label transition ("Running" -> "Done").
 */
export function ChatThreadStatusCard({
  label,
  done,
  runningLabel = "Running",
  doneLabel = "Done",
  progress = done ? 1 : 0.65,
  className,
}: ChatThreadStatusCardProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.24, ease: THREAD_EASE }}
      className={cn(
        "flex max-w-[82%] flex-col gap-1.5 rounded-xl border border-[#2c2a27] bg-[#1a1917]/92 px-3 py-2.5",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-[11px] font-medium text-[#ece6d8]">{label}</span>

        <AnimatePresence mode="wait" initial={false}>
          {done ? (
            <motion.span
              key="status-done"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.16, ease: "linear" }}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300"
            >
              <Check className="h-3 w-3" aria-hidden="true" />
              {doneLabel}
            </motion.span>
          ) : (
            <motion.span
              key="status-running"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.16, ease: "linear" }}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#ff4d1f]/30 bg-[#ff4d1f]/15 px-2 py-0.5 text-[10px] font-semibold text-[#ff4d1f]"
            >
              <Loader2 className="h-2.5 w-2.5 animate-spin" aria-hidden="true" />
              {runningLabel}
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <div className="space-y-1">
        <div className="h-1.5 w-[86%] overflow-hidden rounded-full bg-emerald-500/18">
          <motion.div
            initial={{ scaleX: 0.15 }}
            animate={{ scaleX: progress }}
            transition={{ duration: 0.42, ease: THREAD_EASE }}
            style={{ transformOrigin: "left center" }}
            className={cn("h-full w-full rounded-full", done ? "bg-emerald-400" : "bg-[#ff4d1f]")}
          />
        </div>
        <div className="h-1.5 w-[62%] rounded-full bg-[#2c2a27]" />
      </div>
    </motion.div>
  );
}

export interface ChatThreadComposerProps {
  value: string;
  onChange: (e: ChangeEvent<HTMLTextAreaElement>) => void;
  onKeyDown: (e: KeyboardEvent<HTMLTextAreaElement>) => void;
  onSubmit: () => void;
  inputRef?: RefObject<HTMLTextAreaElement | null>;
  disabled?: boolean;
  sending?: boolean;
  placeholder?: string;
  className?: string;
}

/**
 * Pill-shaped bottom composer ("Ask a follow-up...") with a circular vermilion send button.
 * Uses text-base on mobile to avoid iOS Safari auto-zoom.
 */
export function ChatThreadComposer({
  value,
  onChange,
  onKeyDown,
  onSubmit,
  inputRef,
  disabled = false,
  sending = false,
  placeholder = "Ask a follow-up...",
  className,
}: ChatThreadComposerProps) {
  const canSend = value.trim().length > 0 && !sending && !disabled;

  return (
    <div
      className={cn(
        "relative flex w-full items-end rounded-full border border-[#2c2a27] bg-[#1a1917] py-1 transition-all focus-within:border-[#ff4d1f]/75 focus-within:ring-2 focus-within:ring-[#ff4d1f]/20",
        className
      )}
    >
      <textarea
        ref={inputRef}
        rows={1}
        value={value}
        onChange={onChange}
        onKeyDown={onKeyDown}
        disabled={disabled || sending}
        placeholder={placeholder}
        style={{ colorScheme: "dark" }}
        className="max-h-36 min-h-[44px] w-full resize-none overflow-y-auto bg-transparent py-2.5 pl-4 pr-12 text-base leading-normal text-[#ece6d8] placeholder-[#7c776e] focus:outline-none sm:min-h-[40px] sm:text-[13.5px]"
      />

      <button
        type="button"
        onClick={onSubmit}
        disabled={!canSend}
        aria-label="Send message"
        className={cn(
          "absolute bottom-1.5 right-1.5 flex h-9 w-9 touch-manipulation items-center justify-center rounded-full transition-all sm:h-8 sm:w-8",
          canSend
            ? "cursor-pointer bg-[#ff4d1f] text-[#141414] hover:bg-[#ff5e33] active:scale-90"
            : "cursor-not-allowed bg-[#2c2a27] text-[#7c776e]"
        )}
      >
        {sending ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <ArrowUp className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
