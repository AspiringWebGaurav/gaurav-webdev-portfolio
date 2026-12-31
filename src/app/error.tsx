"use client";

import { useEffect } from "react";
import { FullPageShell } from "@/components/layout/FullPageShell";
import { NewTabLink } from "@/components/ui/new-tab-link";
import { reportRuntimeError } from "@/lib/observability/error-reporter";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportRuntimeError("app:error-boundary", error);
  }, [error]);

  return (
    <FullPageShell eyebrow="Runtime Error · Recovery">
      <div className="grid w-full grid-cols-1 items-end gap-10 border-t border-b border-[#2c2a27] py-12 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:py-20">
        <div className="min-w-0 lg:col-span-8">
          <p
            aria-hidden="true"
            className="font-display font-black leading-[0.86] tracking-[-0.04em] text-[#ff4d1f]"
            style={{ fontSize: "clamp(3.75rem, 14vw, 10rem)" }}
          >
            ERR
          </p>
          <h1
            className="mt-4 font-display font-extrabold uppercase leading-[0.95] tracking-[-0.025em] text-[#ece6d8]"
            style={{ fontSize: "clamp(1.85rem, 4.6vw, 3.75rem)" }}
          >
            Something went wrong
          </h1>
        </div>

        <div className="flex min-w-0 flex-col gap-5 lg:col-span-4 lg:pb-2">
          <p className="max-w-md text-sm leading-relaxed text-[#a7a194] sm:text-base">
            An unexpected error interrupted this view. You can retry safely right here or
            open the portfolio home in a new tab.
          </p>

          {error.digest ? (
            <p className="w-fit max-w-full break-all border-l-2 border-[#ff4d1f] pl-3 font-mono text-xs text-[#a7a194]">
              Reference ID: {error.digest}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full bg-[#ff4d1f] px-6 text-xs font-semibold uppercase tracking-[0.06em] text-[#141414] transition-opacity hover:opacity-90"
            >
              Try again
            </button>
            <NewTabLink
              href="/"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#2c2a27] px-6 text-xs font-medium uppercase tracking-[0.06em] text-[#ece6d8] transition-colors hover:border-[#ff4d1f]/70 hover:text-[#ff4d1f]"
            >
              Open portfolio home
            </NewTabLink>
          </div>
        </div>
      </div>
    </FullPageShell>
  );
}
