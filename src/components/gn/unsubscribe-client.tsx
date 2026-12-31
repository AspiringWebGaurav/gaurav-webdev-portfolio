"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, CheckCircle2, Info, Loader2, MailMinus } from "lucide-react";
import { GlassLoader } from "@/components/gn/ui/glass-loader";
import { fetchWithTimeout } from "@/lib/gn/resilience";

export type UnsubscribeViewState =
  | "confirm"
  | "unsubscribed"
  | "already_unsubscribed"
  | "invalid"
  | "error";

export function UnsubscribeClient({
  initialState,
  maskedEmail,
  token,
}: {
  initialState: UnsubscribeViewState;
  maskedEmail: string | null;
  token: string;
}) {
  const [state, setState] = useState<UnsubscribeViewState>(initialState);
  const [submitting, setSubmitting] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);

  const handleConfirm = async () => {
    setSubmitting(true);
    setInlineError(null);

    try {
      const res = await fetchWithTimeout(
        "/api/gn/unsubscribe",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        },
        8000,
      );
      const json = (await res.json()) as {
        ok?: boolean;
        state?: string;
        message?: string;
      };

      if (!res.ok || !json.ok) {
        if (json.state === "invalid") {
          setState("invalid");
        } else {
          setInlineError(json.message || "Could not process unsubscribe right now.");
          setState("error");
        }
        return;
      }

      if (json.state === "already_unsubscribed") {
        setState("already_unsubscribed");
      } else {
        setState("unsubscribed");
      }
    } catch {
      setInlineError("Network interrupted. Please try again in a moment.");
      setState("error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-dvh w-full flex-col justify-between bg-[var(--bg)] px-4 py-6 text-[var(--fg)] sm:px-6 lg:px-10">
      <header className="flex w-full items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[var(--accent)] text-[11px] font-semibold text-[var(--accent-fg)]">
            GN
          </div>
          <span className="truncate text-xs font-medium tracking-tight text-[var(--fg)]">
            Gaurav Newsletter
          </span>
        </div>
        <a
          href="https://gauravpatil.site"
          className="shrink-0 text-[11px] text-[var(--fg-muted)] underline decoration-dotted underline-offset-4 hover:text-[var(--fg)]"
        >
          gauravpatil.site
        </a>
      </header>

      <section className="mx-auto w-full max-w-md border-y border-[var(--border)] py-8">
        <AnimatePresence mode="wait">
          {state === "confirm" ? (
            <motion.div
              key="confirm"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
            >
              <div className="mb-3 flex items-center gap-2">
                <MailMinus className="h-5 w-5 text-[var(--fg-muted)]" />
                <span className="text-[10px] font-medium tracking-widest text-[var(--fg-subtle)]">
                  CONFIRM UNSUBSCRIBE
                </span>
              </div>
              <h1 className="text-xl font-semibold tracking-tight text-[var(--fg)] sm:text-2xl">
                Want to unsubscribe?
              </h1>
              <p className="mt-2.5 text-xs leading-relaxed text-[var(--fg-muted)] sm:text-sm">
                {maskedEmail
                  ? `Confirm below to remove ${maskedEmail} from Gaurav's Newsletter list. You will stop receiving future updates and policy notices.`
                  : "Confirm below to remove your email from Gaurav's Newsletter list."}
              </p>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleConfirm()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-fg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Unsubscribing...</span>
                    </>
                  ) : (
                    <span>Unsubscribe</span>
                  )}
                </button>
                <a
                  href="https://gauravpatil.site"
                  className="text-xs text-[var(--fg-subtle)] underline decoration-dotted underline-offset-4 hover:text-[var(--fg)]"
                >
                  Keep me subscribed
                </a>
              </div>
            </motion.div>
          ) : null}

          {state === "unsubscribed" ? (
            <motion.div
              key="unsubscribed"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
            >
              <div className="mb-3 flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-[var(--ok)]" />
                <span className="text-[10px] font-medium tracking-widest text-[var(--fg-subtle)]">
                  UNSUBSCRIBED
                </span>
              </div>
              <h1 className="text-xl font-semibold tracking-tight text-[var(--fg)] sm:text-2xl">
                You are unsubscribed from the list.
              </h1>
              <p className="mt-2.5 text-xs leading-relaxed text-[var(--fg-muted)] sm:text-sm">
                {maskedEmail
                  ? `${maskedEmail} has been removed from Gaurav's Newsletter. You will not receive future issues.`
                  : "Your email has been removed from Gaurav's Newsletter. You will not receive future issues."}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href="https://gauravpatil.site"
                  className="inline-flex items-center justify-center rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-fg)] transition-opacity hover:opacity-90"
                >
                  Back to portfolio
                </a>
                <Link
                  href="/"
                  className="text-xs text-[var(--fg-subtle)] underline decoration-dotted underline-offset-4 hover:text-[var(--fg)]"
                >
                  Home
                </Link>
              </div>
            </motion.div>
          ) : null}

          {state === "already_unsubscribed" ? (
            <motion.div
              key="already"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
            >
              <div className="mb-3 flex items-center gap-2">
                <Info className="h-5 w-5 text-[var(--fg-muted)]" />
                <span className="text-[10px] font-medium tracking-widest text-[var(--fg-subtle)]">
                  ALREADY UNSUBSCRIBED
                </span>
              </div>
              <h1 className="text-xl font-semibold tracking-tight text-[var(--fg)] sm:text-2xl">
                Already unsubscribed.
              </h1>
              <p className="mt-2.5 text-xs leading-relaxed text-[var(--fg-muted)] sm:text-sm">
                {maskedEmail
                  ? `${maskedEmail} is already unsubscribed from the list. No further action is needed.`
                  : "This email address is already unsubscribed from the list. No further action is needed."}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href="https://gauravpatil.site"
                  className="inline-flex items-center justify-center rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-fg)] transition-opacity hover:opacity-90"
                >
                  Back to portfolio
                </a>
                <Link
                  href="/"
                  className="text-xs text-[var(--fg-subtle)] underline decoration-dotted underline-offset-4 hover:text-[var(--fg)]"
                >
                  Home
                </Link>
              </div>
            </motion.div>
          ) : null}

          {state === "error" ? (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
            >
              <div className="mb-3 flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-[var(--warn)]" />
                <span className="text-[10px] font-medium tracking-widest text-[var(--fg-subtle)]">
                  TRY AGAIN
                </span>
              </div>
              <h1 className="text-xl font-semibold tracking-tight text-[var(--fg)] sm:text-2xl">
                Could not complete request.
              </h1>
              <p className="mt-2.5 text-xs leading-relaxed text-[var(--fg-muted)] sm:text-sm">
                {inlineError ||
                  "Something interrupted the unsubscribe request. Please try again in a moment."}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleConfirm()}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-fg)] transition-opacity hover:opacity-90 disabled:opacity-60"
                >
                  {submitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : null}
                  <span>Retry</span>
                </button>
                <a
                  href="https://gauravpatil.site"
                  className="text-xs text-[var(--fg-subtle)] underline decoration-dotted underline-offset-4 hover:text-[var(--fg)]"
                >
                  Back to portfolio
                </a>
              </div>
            </motion.div>
          ) : null}

          {state === "invalid" ? (
            <motion.div
              key="invalid"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
            >
              <div className="mb-3 flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-[var(--warn)]" />
                <span className="text-[10px] font-medium tracking-widest text-[var(--fg-subtle)]">
                  INVALID LINK
                </span>
              </div>
              <h1 className="text-xl font-semibold tracking-tight text-[var(--fg)] sm:text-2xl">
                Link is invalid or expired.
              </h1>
              <p className="mt-2.5 text-xs leading-relaxed text-[var(--fg-muted)] sm:text-sm">
                Please open the latest unsubscribe link from a recent email from
                Gaurav&apos;s Newsletter.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href="https://gauravpatil.site"
                  className="inline-flex items-center justify-center rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-fg)] transition-opacity hover:opacity-90"
                >
                  Back to portfolio
                </a>
                <Link
                  href="/"
                  className="text-xs text-[var(--fg-subtle)] underline decoration-dotted underline-offset-4 hover:text-[var(--fg)]"
                >
                  Home
                </Link>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </section>

      <footer className="flex w-full flex-wrap items-center justify-between gap-2 text-[10px] text-[var(--fg-subtle)]">
        <span>© {new Date().getFullYear()} Gaurav Patil</span>
        <div className="flex items-center gap-3">
          <a
            href="/terms"
            className="underline decoration-dotted hover:text-[var(--fg)]"
          >
            Terms
          </a>
          <a
            href="/privacy"
            className="underline decoration-dotted hover:text-[var(--fg)]"
          >
            Privacy
          </a>
        </div>
      </footer>

      <GlassLoader open={submitting} label="Updating subscription..." />
    </main>
  );
}
