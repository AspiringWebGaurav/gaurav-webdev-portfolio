"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface SmartMediaProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  wrapperClassName?: string;
  loading?: "lazy" | "eager";
  fetchPriority?: "high" | "low" | "auto";
  spinnerSize?: "sm" | "md";
  tone?: "dark" | "light";
  ariaHidden?: boolean;
}

export function SmartMedia({
  src,
  alt,
  width,
  height,
  className,
  wrapperClassName,
  loading = "lazy",
  fetchPriority,
  spinnerSize = "md",
  tone = "dark",
  ariaHidden,
}: SmartMediaProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");

  const resolvedSrc =
    retryCount === 0
      ? src
      : `${src}${src.includes("?") ? "&" : "?"}retry=${retryCount}`;

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      const raf = window.requestAnimationFrame(() => setStatus("loaded"));
      return () => window.cancelAnimationFrame(raf);
    }
  }, [resolvedSrc]);

  const handleRetry = () => {
    setStatus("loading");
    setRetryCount((prev) => prev + 1);
  };

  const handleError = () => {
    // One silent auto-retry handles transient aborts during fast scroll / rebuilds
    if (retryCount < 1) {
      setStatus("loading");
      setRetryCount((prev) => prev + 1);
      return;
    }
    setStatus("error");
  };

  const spinnerDim = spinnerSize === "sm" ? "h-4 w-4 border-2" : "h-7 w-7 border-[2.5px]";
  const isDark = tone === "dark";

  return (
    <span
      className={cn(
        "relative block h-full w-full overflow-hidden",
        status === "loading"
          ? isDark
            ? "media-shimmer media-shimmer--dark"
            : "media-shimmer media-shimmer--light"
          : undefined,
        wrapperClassName
      )}
      aria-busy={status === "loading" ? true : undefined}
    >
      <img
        ref={imgRef}
        src={resolvedSrc}
        alt={alt}
        width={width}
        height={height}
        loading={loading}
        fetchPriority={fetchPriority}
        aria-hidden={ariaHidden}
        onLoad={() => setStatus("loaded")}
        onError={handleError}
        className={cn(
          "block h-full w-full transition-opacity duration-300 ease-out",
          status === "loaded" ? "opacity-100" : "opacity-0",
          className
        )}
      />

      {status === "loading" ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 grid place-items-center"
        >
          <span
            className={cn(
              spinnerDim,
              "animate-[spin_0.6s_linear_infinite] rounded-full border-[#ff4d1f] border-b-transparent"
            )}
          />
        </span>
      ) : null}

      {status === "error" ? (
        <span
          className={cn(
            "absolute inset-0 flex flex-col items-center justify-center gap-2 p-2 text-center",
            isDark ? "bg-[#191816] text-[#a7a194]" : "bg-[#f1efe9] text-[#5c5a55]"
          )}
        >
          {spinnerSize === "md" ? (
            <>
              <span className="font-mono text-[10.5px] uppercase tracking-[0.06em]">
                Image unavailable
              </span>
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full border border-[#ff4d1f]/60 bg-[#ff4d1f]/10 px-4 text-xs font-medium text-[#ff4d1f] transition-colors touch-manipulation active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff4d1f] [@media(hover:hover)]:hover:bg-[#ff4d1f]/20"
              >
                Retry
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleRetry}
              aria-label={`Retry loading ${alt || "image"}`}
              className="grid h-full w-full cursor-pointer place-items-center text-[10px] font-mono text-[#ff4d1f] touch-manipulation active:scale-95 focus-visible:outline-2 focus-visible:outline-[#ff4d1f]"
            >
              ↻
            </button>
          )}
        </span>
      ) : null}
    </span>
  );
}
