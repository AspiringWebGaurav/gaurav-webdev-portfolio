"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

interface UpdateReloadOverlayProps {
  visible: boolean;
  fadingOut: boolean;
  version: string;
}

export function UpdateReloadOverlay({ visible, fadingOut, version }: UpdateReloadOverlayProps) {
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setEntered(visible));
    return () => cancelAnimationFrame(raf);
  }, [visible]);

  if (!visible || typeof document === "undefined") return null;

  return createPortal(
    <div
      id="ota-reload-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ota-reload-title"
      style={{
        backdropFilter: "blur(18px) saturate(1.25)",
        WebkitBackdropFilter: "blur(18px) saturate(1.25)",
        transform: "translateZ(0)",
      }}
      className={`fixed inset-0 z-50 flex h-dvh w-dvw touch-none select-none flex-col items-center justify-center overflow-hidden bg-[#141414]/88 px-6 text-center text-[#ece6d8] transition-opacity duration-300 ${
        entered && !fadingOut ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        aria-hidden="true"
        className="gp-spotlight pointer-events-none absolute h-64 w-64 rounded-full sm:h-80 sm:w-80"
        style={{
          background:
            "radial-gradient(circle, rgba(5, 150, 105, 0.2) 0%, rgba(255, 77, 31, 0.12) 45%, transparent 72%)",
        }}
      />

      <div className="relative flex h-24 w-24 items-center justify-center sm:h-28 sm:w-28" aria-hidden="true">
        <span className="gp-orbit-cw pointer-events-none absolute inset-0 rounded-full border border-dashed border-[#ff4d1f]/40" />
        <span className="gp-sonar pointer-events-none absolute inset-2.5 rounded-full border border-[#34d399]/40 sm:inset-3" />
        <span className="gp-orbit-ccw pointer-events-none absolute inset-2.5 rounded-full border-[1.5px] border-transparent border-t-[#34d399] border-r-[#ff4d1f]/50 sm:inset-3 sm:border-2" />
        <span className="relative flex h-11 w-11 items-center justify-center rounded-full border border-[#2c2a27] bg-[#1b1b1b]/90">
          <svg
            className="h-4 w-4 text-[#34d399]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 12a9 9 0 1 1-2.64-6.36" />
            <path d="M21 3v6h-6" />
          </svg>
        </span>
      </div>

      <p
        id="ota-reload-title"
        className="relative mt-5 font-display text-2xl font-normal tracking-[-0.015em] text-[#ece6d8] sm:text-[26px]"
      >
        Updating to V{version}
      </p>
      <p
        id="ota-reload-sub"
        className="relative mt-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[#34d399]"
      >
        Reloading website…
      </p>
    </div>,
    document.body
  );
}
