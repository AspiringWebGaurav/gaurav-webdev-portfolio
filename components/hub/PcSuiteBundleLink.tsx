"use client";

import React from "react";
import { Package } from "lucide-react";

export const PC_SUITE_DOWNLOAD_URL = "https://gphost.eu.cc/raw/WkL2sDK3iGCD";

export function PcSuiteBundleLink({ className = "" }: { className?: string }) {
  return (
    <div
      className={`text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center justify-center gap-1.5 flex-wrap ${className}`}
    >
      <Package className="w-3.5 h-3.5 text-amber-500 shrink-0" />
      <span>Want all 6 Windows apps in one?</span>
      <a
        href={PC_SUITE_DOWNLOAD_URL}
        download="gp-pc-suite.exe"
        data-downex-bypass="true"
        className="font-semibold text-zinc-900 dark:text-zinc-100 underline decoration-amber-500/60 underline-offset-2 hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
      >
        Get Gaurav&apos;s PC Suite (10.87 MB)
      </a>
    </div>
  );
}
