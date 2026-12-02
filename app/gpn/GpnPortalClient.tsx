"use client";

import React, { useState, useEffect } from "react";
import {
  BookOpen,
  Globe,
  ShieldCheck,
  Zap,
  Lock,
  ExternalLink,
  Download,
  Copy,
  Check,
  Eye,
  EyeOff,
} from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Spotlight } from "@/components/ui/Spotlight";
import { LaunchpadHaptics } from "@/components/self/LaunchpadHaptics";
import { useTheme } from "@/lib/theme";
import { getSubdomainUrl } from "@/lib/theme/navigation";
import { writeThemeCookieSync } from "@/lib/theme/cookie";
import { AppLegalLink } from "@/components/apps/AppLegalLayout";
import { PcSuiteBundleLink } from "@/components/hub/PcSuiteBundleLink";

const WEB_APP_URL = "https://gpnotes.eu.cc";
const UNIFIED_HUB_URL = "https://gpnotes.eu.cc/download";
const GPN_SHA256 =
  "40501891bd8fab6f41af402d4b244d98a32489aaf7102a93417013f9b6a7ba02";

interface GpnPortalClientProps {
  desktopDownloadUrl: string;
  desktopShareUrl: string;
}

export default function GpnPortalClient({
  desktopDownloadUrl,
  desktopShareUrl,
}: GpnPortalClientProps) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [startingDownload, setStartingDownload] = useState(false);
  const [showHash, setShowHash] = useState(false);
  const [copiedHash, setCopiedHash] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const resolveUrl = (rawUrl: string) =>
    mounted ? getSubdomainUrl(rawUrl, resolvedTheme) : rawUrl;

  const handleCopyHash = async () => {
    try {
      await navigator.clipboard.writeText(GPN_SHA256);
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 2000);
    } catch {}
  };

  return (
    <main
      data-portal="gpn-download"
      className="relative w-full h-[100dvh] max-h-dvh flex flex-col justify-between overflow-hidden select-none bg-slate-50 dark:bg-[#030712] text-slate-900 dark:text-zinc-100 transition-colors duration-200"
    >
      <LaunchpadHaptics />

      {/* Spotlight ambient glow in dark mode */}
      <div className="pointer-events-none select-none hidden dark:block">
        <Spotlight
          className="-top-24 left-1/3 h-[90vh] w-[70vw]"
          fill="#06b6d4"
        />
      </div>

      {/* =======================================================================
          EDGE-TO-EDGE NAVBAR
          ======================================================================= */}
      <header className="shrink-0 w-full border-b border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md px-4 sm:px-6 lg:px-8 py-3 z-20">
        <div className="w-full flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-600 dark:text-cyan-400 flex items-center justify-center font-bold shadow-2xs shrink-0">
              <BookOpen className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight leading-none">
                  GPN Notes
                </h1>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border border-cyan-500/30">
                  v0.0.1
                </span>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                  Live
                </span>
              </div>
              <p className="text-[11px] text-cyan-600 dark:text-cyan-400 font-mono mt-0.5 leading-none">
                gpn.apps.gauravpatil.site
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <ThemeToggle variant="inline" className="w-8 h-8 rounded-lg shrink-0" />
            <AppLegalLink
              slug="gpn"
              href="/docs"
              newTab
              className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold border border-slate-200 dark:border-white/10 transition-all inline-flex items-center gap-1.5 shadow-2xs"
            >
              <span>Docs</span>
              <span className="text-[10px] text-slate-400">↗</span>
            </AppLegalLink>
            <a
              href={resolveUrl("https://apps.gauravpatil.site")}
              suppressHydrationWarning
              onClick={() => writeThemeCookieSync(resolvedTheme)}
              className="hidden sm:inline-flex px-2.5 sm:px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold border border-slate-200 dark:border-white/10 transition-all items-center gap-1.5 shadow-2xs"
            >
              <span>Apps Hub</span>
              <span className="text-[10px] text-slate-400">↗</span>
            </a>
            <a
              href={resolveUrl("https://gauravpatil.site")}
              suppressHydrationWarning
              onClick={() => writeThemeCookieSync(resolvedTheme)}
              className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-xs transition-all inline-flex items-center gap-1 active:scale-95"
            >
              <span>Portfolio</span>
              <span className="text-[10px]">↗</span>
            </a>
          </div>
        </div>
      </header>

      {/* =======================================================================
          HERO BODY — 100dvh Single View
          ======================================================================= */}
      <div className="relative z-10 w-full max-w-4xl mx-auto px-4 sm:px-6 flex-1 min-h-0 flex flex-col justify-center items-center text-center my-auto">
        <h2 className="text-2xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
          Private, Encrypted <br />
          <span className="bg-gradient-to-r from-cyan-500 to-blue-600 bg-clip-text text-transparent">
            Personal Notes Workspace
          </span>
        </h2>

        <p className="mt-2.5 sm:mt-3 text-xs sm:text-sm md:text-base text-slate-600 dark:text-slate-300 max-w-lg leading-relaxed">
          Local-first personal knowledge base with real-time peer collaboration (Yjs/WebRTC), local SQLite storage, rich TipTap formatting, and zero-knowledge encryption.
        </p>

        {/* Live Download & Web App CTAs */}
        <div className="mt-4 sm:mt-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 w-full max-w-xl">
          <a
            href={desktopDownloadUrl}
            download="GpnSetup.exe"
            data-downex-bypass="true"
            onClick={() => {
              setStartingDownload(true);
              setTimeout(() => setStartingDownload(false), 2200);
            }}
            className="flex-1 px-4 sm:px-5 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs sm:text-[13px] flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-all whitespace-nowrap cursor-pointer"
          >
            <Download className={`w-4 h-4 shrink-0 ${startingDownload ? "animate-bounce" : ""}`} />
            <span>
              {startingDownload
                ? "Starting Download (GpnSetup.exe)..."
                : "Download for Windows"}
            </span>
          </a>

          <a
            href={WEB_APP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="sm:w-auto px-4 sm:px-5 py-3 rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-xs sm:text-[13px] flex items-center justify-center gap-2 border border-slate-200 dark:border-white/10 active:scale-95 transition-all shadow-2xs whitespace-nowrap"
          >
            <Globe className="w-4 h-4 text-cyan-600 dark:text-cyan-400 stroke-[2.2] shrink-0" />
            <span>Open Web App</span>
          </a>
        </div>

        {/* File Info & SHA-256 Verification Row */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
          <span>GpnSetup.exe • 10.51 MB • Win 10/11 x64</span>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <button
            type="button"
            onClick={() => setShowHash((v) => !v)}
            className="inline-flex items-center gap-1 hover:text-cyan-500 transition-colors cursor-pointer"
          >
            {showHash ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
            <span>{showHash ? "Hide SHA-256" : "SHA-256 Checksum"}</span>
          </button>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <a
            href={desktopShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-cyan-500 underline inline-flex items-center gap-1 transition-colors"
          >
            <span>GPHost CDN</span>
            <ExternalLink className="w-3 h-3" />
          </a>
          <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">|</span>
          <a
            href={UNIFIED_HUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-cyan-500 underline hidden sm:inline-flex items-center gap-1 transition-colors"
          >
            <span>gpnotes.eu.cc/download</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
        <PcSuiteBundleLink className="mt-2" />

        {showHash && (
          <div className="mt-2 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[10px] sm:text-[11px] font-mono text-slate-700 dark:text-slate-300 max-w-full">
            <span className="truncate select-all">{GPN_SHA256}</span>
            <button
              type="button"
              onClick={handleCopyHash}
              className="inline-flex items-center gap-1 text-cyan-600 dark:text-cyan-400 font-semibold shrink-0 cursor-pointer"
            >
              {copiedHash ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span>{copiedHash ? "Copied" : "Copy"}</span>
            </button>
          </div>
        )}

        {/* 3 Benefit Cards */}
        <div className="mt-5 sm:mt-7 grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3.5 w-full text-left max-w-3xl">
          <div className="p-3 sm:p-4 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200/90 dark:border-white/10 shadow-2xs">
            <div className="flex items-center gap-1.5 text-cyan-600 dark:text-cyan-400 font-bold text-xs sm:text-sm mb-1">
              <Lock className="w-3.5 h-3.5" />
              <span>Zero-Knowledge</span>
            </div>
            <p className="text-[10px] sm:text-xs text-slate-600 dark:text-slate-400 leading-snug">
              Encrypted end-to-end. Only your authenticated devices hold the decryption keys.
            </p>
          </div>

          <div className="p-3 sm:p-4 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200/90 dark:border-white/10 shadow-2xs">
            <div className="flex items-center gap-1.5 text-cyan-600 dark:text-cyan-400 font-bold text-xs sm:text-sm mb-1">
              <Zap className="w-3.5 h-3.5" />
              <span>CRDT Real-Time</span>
            </div>
            <p className="text-[10px] sm:text-xs text-slate-600 dark:text-slate-400 leading-snug">
              Conflict-free replicated data types with WebRTC peer sync across devices.
            </p>
          </div>

          <div className="p-3 sm:p-4 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200/90 dark:border-white/10 shadow-2xs">
            <div className="flex items-center gap-1.5 text-cyan-600 dark:text-cyan-400 font-bold text-xs sm:text-sm mb-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Offline First</span>
            </div>
            <p className="text-[10px] sm:text-xs text-slate-600 dark:text-slate-400 leading-snug">
              Stored locally in SQLite / IndexedDB. Fully accessible with zero connection.
            </p>
          </div>
        </div>
      </div>

      {/* =======================================================================
          EDGE-TO-EDGE FOOTER
          ======================================================================= */}
      <footer className="shrink-0 w-full border-t border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md px-4 sm:px-6 lg:px-8 py-2.5 z-20">
        <div className="w-full flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-800 dark:text-slate-200">GPN Notes</span>
          </div>

          <nav aria-label="Ecosystem Navigation" className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1 sm:gap-4">
            <span className="inline-flex items-center gap-2.5 sm:gap-3">
              <AppLegalLink slug="gpn" href="/how-to-use" newTab className="hover:text-cyan-500 transition-colors">
                Docs
              </AppLegalLink>
              <AppLegalLink slug="gpn" href="/terms" newTab className="hover:text-cyan-500 transition-colors">
                Terms
              </AppLegalLink>
              <AppLegalLink slug="gpn" href="/privacy" newTab className="hover:text-cyan-500 transition-colors">
                Privacy
              </AppLegalLink>
              <AppLegalLink slug="gpn" href="/aou" newTab className="hover:text-cyan-500 transition-colors">
                AOU
              </AppLegalLink>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700">|</span>
            </span>
            <a
              href={resolveUrl("https://apps.gauravpatil.site")}
              suppressHydrationWarning
              onClick={() => writeThemeCookieSync(resolvedTheme)}
              className="hover:text-cyan-500 transition-colors"
            >
              apps.gauravpatil.site
            </a>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <a
              href={resolveUrl("https://gauravpatil.site")}
              suppressHydrationWarning
              onClick={() => writeThemeCookieSync(resolvedTheme)}
              className="hover:text-cyan-500 transition-colors"
            >
              gauravpatil.site
            </a>
          </nav>
        </div>
      </footer>
    </main>
  );
}
