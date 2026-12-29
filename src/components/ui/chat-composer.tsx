"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUp, Smile, Square } from "lucide-react";
import { cn } from "@/lib/utils";

const EMOJIS = ["👍", "🎉", "🙏", "🔥", "✨", "👀", "🚀", "💡"];

export interface ChatComposerInputProps {
  value: string;
  onChange: (e: ChangeEvent<HTMLTextAreaElement>) => void;
  onValueChange?: (next: string) => void;
  onKeyDown: (e: KeyboardEvent<HTMLTextAreaElement>) => void;
  onSubmit: () => void;
  inputRef?: RefObject<HTMLTextAreaElement | null>;
  disabled?: boolean;
  sending?: boolean;
  maxLength?: number;
  placeholder?: string;
  className?: string;
}

/**
 * Polished AI Chat Composer inspired by @emiralbayrak038/components/chat-composer,
 * adapted natively to proto's obsidian (#141414 / #1a1917), cream (#ece6d8),
 * and vermilion (#ff4d1f) design system with motion/react.
 *
 * Includes only backend-supported controls for real human live chat:
 * auto-expanding textarea, animated emoji picker, live character counter,
 * morphing Send button with spinner ring, and Enter/Shift+Enter hint.
 */
export function ChatComposerInput({
  value,
  onChange,
  onValueChange,
  onKeyDown,
  onSubmit,
  inputRef,
  disabled = false,
  sending = false,
  maxLength = 2000,
  placeholder = "Write a message to Gaurav...",
  className,
}: ChatComposerInputProps) {
  const prefersReducedMotion = useReducedMotion();
  const internalRef = useRef<HTMLTextAreaElement | null>(null);
  const textareaRef = inputRef ?? internalRef;
  const [emojiOpen, setEmojiOpen] = useState(false);
  const emojiRef = useRef<HTMLDivElement>(null);
  const uid = useId();
  const [caret, setCaret] = useState(value.length);

  useEffect(() => {
    if (!emojiOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!emojiRef.current?.contains(e.target as Node)) setEmojiOpen(false);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setEmojiOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [emojiOpen]);

  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [value, textareaRef]);

  const insertEmoji = (em: string) => {
    const el = textareaRef.current;
    const pos = el ? (el.selectionStart ?? caret) : caret;
    const next = (value.slice(0, pos) + em + value.slice(pos)).slice(0, maxLength);
    const nextPos = Math.min(pos + em.length, next.length);

    if (onValueChange) {
      onValueChange(next);
    } else {
      const synthetic = {
        target: { value: next },
        currentTarget: { value: next },
      } as ChangeEvent<HTMLTextAreaElement>;
      onChange(synthetic);
    }

    setCaret(nextPos);
    requestAnimationFrame(() => {
      const node = textareaRef.current;
      if (!node) return;
      node.focus();
      try {
        node.setSelectionRange(nextPos, nextPos);
      } catch {
        // Ignore selection error on unsupported input states
      }
    });
  };

  const canSend = value.trim().length > 0 && !sending && !disabled;
  const nearLimit = value.length > maxLength * 0.9;

  return (
    <div className={cn("w-full min-w-0", className)}>
      <div
        className={cn(
          "relative rounded-2xl border border-[#2c2a27] bg-[#1a1917] transition-all",
          "focus-within:border-[#ff4d1f]/75 focus-within:bg-[#161513] focus-within:ring-2 focus-within:ring-[#ff4d1f]/18"
        )}
      >
        <label htmlFor={`${uid}-input`} className="sr-only">
          Message to Gaurav
        </label>

        <textarea
          ref={textareaRef}
          id={`${uid}-input`}
          rows={1}
          value={value}
          maxLength={maxLength}
          disabled={disabled || sending}
          placeholder={placeholder}
          onChange={(e) => {
            onChange(e);
            setCaret(e.target.selectionStart ?? e.target.value.length);
          }}
          onSelect={(e) => setCaret(e.currentTarget.selectionStart ?? value.length)}
          onKeyDown={onKeyDown}
          style={{ colorScheme: "dark" }}
          className="block max-h-[120px] min-h-[44px] w-full resize-none bg-transparent px-3.5 pb-1 pt-3 text-base leading-relaxed text-[#ece6d8] outline-none placeholder:text-[#7c776e] sm:text-[13.5px]"
        />

        <div className="flex items-center gap-1 px-1.5 pb-1.5">
          {/* Emoji Picker Popover */}
          <div ref={emojiRef} className="relative">
            <button
              type="button"
              aria-label="Insert emoji"
              aria-expanded={emojiOpen}
              disabled={disabled || sending}
              onClick={() => setEmojiOpen((o) => !o)}
              className={cn(
                "grid h-9 w-9 cursor-pointer touch-manipulation place-items-center rounded-xl text-[#a7a194] transition-colors hover:bg-[#24221f] hover:text-[#ece6d8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff4d1f] sm:h-8 sm:w-8",
                emojiOpen && "bg-[#24221f] text-[#ff4d1f]",
                (disabled || sending) && "cursor-not-allowed opacity-45"
              )}
            >
              <Smile className="h-4 w-4" aria-hidden="true" />
            </button>

            <AnimatePresence>
              {emojiOpen && (
                <motion.div
                  initial={
                    prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6, scale: 0.96 }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: 6, scale: 0.96 }
                  }
                  transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute bottom-full left-0 z-40 mb-2 grid w-[176px] grid-cols-4 gap-0.5 rounded-xl border border-[#2c2a27] bg-[#1a1917] p-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.55)]"
                >
                  {EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      aria-label={`Insert ${em}`}
                      onClick={() => {
                        insertEmoji(em);
                        setEmojiOpen(false);
                      }}
                      className="grid h-9 w-9 cursor-pointer touch-manipulation place-items-center rounded-lg text-lg transition-transform hover:scale-110 hover:bg-[#24221f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff4d1f]"
                    >
                      {em}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Live character counter */}
          <span
            aria-label={`${value.length} of ${maxLength} characters`}
            className={cn(
              "ml-auto mr-1.5 font-mono text-[10.5px] tabular-nums transition-colors",
              nearLimit ? "text-amber-400" : "text-[#7c776e]"
            )}
          >
            {value.length}/{maxLength}
          </span>

          {/* Morphing Send Button with rotating ring while sending */}
          <motion.button
            type="button"
            onClick={onSubmit}
            disabled={!canSend}
            aria-label={sending ? "Sending message" : "Send message"}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.92 }}
            animate={{ borderRadius: sending ? 10 : 999 }}
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
            className={cn(
              "relative grid h-9 w-9 touch-manipulation place-items-center overflow-hidden transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff4d1f] sm:h-8 sm:w-8",
              sending
                ? "cursor-wait bg-[#ff4d1f] text-[#141414]"
                : canSend
                  ? "cursor-pointer bg-[#ff4d1f] text-[#141414] hover:bg-[#ff5e33]"
                  : "cursor-not-allowed bg-[#2c2a27] text-[#7c776e]"
            )}
          >
            {sending && !prefersReducedMotion && (
              <motion.span
                aria-hidden="true"
                className="absolute inset-0 rounded-[inherit] border-2 border-transparent border-t-[#141414]/65"
                animate={{ rotate: 360 }}
                transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
              />
            )}

            <AnimatePresence mode="popLayout" initial={false}>
              {sending ? (
                <motion.span
                  key="sending"
                  initial={prefersReducedMotion ? { opacity: 1 } : { scale: 0, rotate: -90 }}
                  animate={{ scale: 1, rotate: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { scale: 0 }}
                  transition={{ type: "spring", stiffness: 500, damping: 24 }}
                >
                  <Square className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                </motion.span>
              ) : (
                <motion.span
                  key="send"
                  initial={prefersReducedMotion ? { opacity: 1 } : { scale: 0, y: 6 }}
                  animate={{ scale: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { scale: 0, y: -6 }}
                  transition={{ type: "spring", stiffness: 500, damping: 24 }}
                >
                  <ArrowUp className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </div>

      <p className="mt-1.5 text-center text-[10.5px] text-[#7c776e]">
        <kbd className="font-sans font-medium text-[#a7a194]">Enter</kbd> to send &middot;{" "}
        <kbd className="font-sans font-medium text-[#a7a194]">Shift + Enter</kbd> for a new line
      </p>
    </div>
  );
}
