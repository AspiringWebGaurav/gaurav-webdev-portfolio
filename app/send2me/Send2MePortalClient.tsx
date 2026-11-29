"use client";

import React, { useState, useEffect } from "react";
import {
  ArrowLeftRight,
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

const WEB_APP_URL = "https://send2me.eu.cc";
const WEB_DOWNLOAD_URL = "https://send2me.eu.cc/download";
const SEND2ME_SHA256 =
  "80e56ad7290dad0563cde843d035488c56cebae4f32dd651da3ad22c2e296148";

interface Send2MePortalClientProps {
  desktopDownloadUrl: string;
  desktopShareUrl: string;
}

export default function Send2MePortalClient({
  desktopDownloadUrl,
  desktopShareUrl,
}: Send2MePortalClientProps) {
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
      await navigator.clipboard.writeText(SEND2ME_SHA256);
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 2000);
    } catch {}
  };

  return (
    <main
      data-portal="send2me-download"
      className="relative w-full h-[100dvh] max-h-dvh flex flex-col justify-between overflow-hidden select-none bg-slate-50 dark:bg-[#030712] text-slate-900 dark:text-zinc-100 transition-colors duration-200"
    >
      <LaunchpadHaptics />

      {/* Spotlight ambient glow in dark mode */}
      <div className="pointer-events-none select-none hidden dark:block">
        <Spotlight
          className="-top-24 left-1/3 h-[90vh] w-[70vw]"
          fill="#6366f1"
        />
      </div>

      {/* =======================================================================
          EDGE-TO-EDGE NAVBAR
          ======================================================================= */}
      <header className="shrink-0 w-full border-b border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md px-4 sm:px-6 lg:px-8 py-3 z-20">
        <div className="w-full flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold shadow-2xs shrink-0">
              <ArrowLeftRight className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight leading-none">
                  Send2Me
                </h1>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border border-indigo-500/30">
                  v0.0.1
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live &bull; v0.0.1
                </span>
              </div>
              <p className="text-[11px] text-indigo-600 dark:text-indigo-400 font-mono mt-0.5 leading-none">
                send2me.apps.gauravpatil.site
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <ThemeToggle variant="inline" className="w-8 h-8 rounded-lg shrink-0" />
            <AppLegalLink
              slug="send2me"
              href="/docs"
              newTab
              className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold border border-slate-200 dark:border-white/10 transition-all inline-flex items-center gap-1.5 shadow-2xs"
            >
              <span>Docs</span>
              <span className="text-[10px] text-slate-400">&#8599;</span>
            </AppLegalLink>
            <a
              href={resolveUrl("https://apps.gauravpatil.site")}
              suppressHydrationWarning
              onClick={() => writeThemeCookieSync(resolvedTheme)}
              className="hidden sm:inline-flex px-2.5 sm:px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold border border-slate-200 dark:border-white/10 transition-all items-center gap-1.5 shadow-2xs"
            >
              <span>Apps Hub</span>
              <span className="text-[10px] text-slate-400">&#8599;</span>
            </a>
            <a
              href={resolveUrl("https://gauravpatil.site")}
              suppressHydrationWarning
              onClick={() => writeThemeCookieSync(resolvedTheme)}
              className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs transition-all inline-flex items-center gap-1 active:scale-95"
            >
              <span>Portfolio</span>
              <span className="text-[10px]">&#8599;</span>
            </a>
          </div>
        </div>
      </header>

      {/* =======================================================================
          HERO BODY — 100dvh Single View
          ======================================================================= */}
      <div className="relative z-10 w-full max-w-4xl mx-auto px-4 sm:px-6 flex-1 min-h-0 flex flex-col justify-center items-center text-center my-auto">
        <h2 className="text-2xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
          Direct Peer-to-Peer <br />
          <span className="bg-gradient-to-r from-indigo-500 to-purple-600 bg-clip-text text-transparent">
            Transfer &amp; Live Folder Sync
          </span>
        </h2>

        <p className="mt-2.5 sm:mt-3 text-xs sm:text-sm md:text-base text-slate-600 dark:text-slate-300 max-w-lg leading-relaxed">
          Send up to 10GB directly between devices and sync folders in real time using Rust, Tauri, Iroh QUIC, and WebRTC — zero cloud storage and zero signups.
        </p>

        {/* Live Download & Web App CTAs */}
        <div className="mt-4 sm:mt-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 w-full max-w-xl">
          <a
            href={desktopDownloadUrl}
            download="Send2MeSetup.exe"
            data-downex-bypass="true"
            onClick={() => {
              setStartingDownload(true);
              setTimeout(() => setStartingDownload(false), 2200);
            }}
            className="flex-1 px-4 sm:px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs sm:text-[13px] flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-all whitespace-nowrap cursor-pointer"
          >
            <Download className={`w-4 h-4 shrink-0 ${startingDownload ? "animate-bounce" : ""}`} />
            <span>
              {startingDownload
                ? "Starting Download (Send2MeSetup.exe)..."
                : "Download for Windows \u2022 v0.0.1"}
            </span>
          </a>

          <a
            href={WEB_APP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="sm:w-auto px-4 sm:px-5 py-3 rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-xs sm:text-[13px] flex items-center justify-center gap-2 border border-slate-200 dark:border-white/10 active:scale-95 transition-all shadow-2xs whitespace-nowrap"
          >
            <Globe className="w-4 h-4 text-indigo-600 dark:text-indigo-400 stroke-[2.2] shrink-0" />
            <span>Open Web App (send2me.eu.cc)</span>
          </a>
        </div>

        {/* File Info & SHA-256 Verification Row */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
          <span>Send2MeSetup.exe &bull; 33.05 MB &bull; Win 10/11 x64</span>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <button
            type="button"
            onClick={() => setShowHash((v) => !v)}
            className="inline-flex items-center gap-1 hover:text-indigo-500 transition-colors cursor-pointer"
          >
            {showHash ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
            <span>{showHash ? "Hide SHA-256" : "SHA-256 Checksum"}</span>
          </button>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <a
            href={desktopShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-indigo-500 underline inline-flex items-center gap-1 transition-colors"
          >
            <span>GPHost CDN</span>
            <ExternalLink className="w-3 h-3" />
          </a>
          <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">|</span>
          <a
            href={WEB_DOWNLOAD_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-indigo-500 underline hidden sm:inline-flex items-center gap-1 transition-colors"
          >
            <span>send2me.eu.cc/download</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {showHash && (
          <div className="mt-2 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[10px] sm:text-[11px] font-mono text-slate-700 dark:text-slate-300 max-w-full">
            <span className="truncate select-all">{SEND2ME_SHA256}</span>
            <button
              type="button"
              onClick={handleCopyHash}
              className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-semibold shrink-0 cursor-pointer"
            >
              {copiedHash ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span>{copiedHash ? "Copied" : "Copy"}</span>
            </button>
          </div>
        )}

        {/* 3 Benefit Cards */}
        <div className="mt-5 sm:mt-7 grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3.5 w-full text-left max-w-3xl">
          <div className="p-3 sm:p-4 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200/90 dark:border-white/10 shadow-2xs">
            <div className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 font-bold text-xs sm:text-sm mb-1">
              <Lock className="w-3.5 h-3.5" />
              <span>Zero Cloud Storage</span>
            </div>
            <p className="text-[10px] sm:text-xs text-slate-600 dark:text-slate-400 leading-snug">
              Encrypted peer-to-peer streams ensure your files move device-to-device without touching cloud disks.
            </p>
          </div>

          <div className="p-3 sm:p-4 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200/90 dark:border-white/10 shadow-2xs">
            <div className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 font-bold text-xs sm:text-sm mb-1">
              <Zap className="w-3.5 h-3.5" />
              <span>Rust + WebRTC Mesh</span>
            </div>
            <p className="text-[10px] sm:text-xs text-slate-600 dark:text-slate-400 leading-snug">
              High-throughput QUIC and WebRTC channels connect Windows desktops and browsers effortlessly.
            </p>
          </div>

          <div className="p-3 sm:p-4 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200/90 dark:border-white/10 shadow-2xs">
            <div className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 font-bold text-xs sm:text-sm mb-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Verified Native Client</span>
            </div>
            <p className="text-[10px] sm:text-xs text-slate-600 dark:text-slate-400 leading-snug">
              Hardware AES-GCM verified silent OTA updates, S2M tray standby, and zero telemetry.
            </p>
          </div>
        </div>
      </div>

      {/* =======================================================================
          MINIMAL SINGLE-LINE FOOTER
          ======================================================================= */}
      <footer className="relative z-20 shrink-0 w-full h-11 px-4 sm:px-6 lg:px-8 border-t border-slate-200/70 dark:border-white/10 bg-white/70 dark:bg-slate-950/70 backdrop-blur-md flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-semibold text-slate-800 dark:text-slate-200 shrink-0">Send2Me</span>
          <span className="hidden sm:inline">&bull;</span>
          <span className="hidden sm:inline truncate">Direct P2P Transfer &amp; Sync</span>
        </div>

        <nav className="flex items-center gap-3 font-mono text-[10.5px] sm:text-[11px] shrink-0">
          <AppLegalLink slug="send2me" href="/how-to-use" newTab className="hover:text-slate-900 dark:hover:text-white transition-colors">
            Guide
          </AppLegalLink>
          <span className="text-slate-300 dark:text-slate-700">&middot;</span>
          <AppLegalLink slug="send2me" href="/terms" newTab className="hover:text-slate-900 dark:hover:text-white transition-colors">
            Terms
          </AppLegalLink>
          <span className="text-slate-300 dark:text-slate-700">&middot;</span>
          <AppLegalLink slug="send2me" href="/privacy" newTab className="hover:text-slate-900 dark:hover:text-white transition-colors">
            Privacy
          </AppLegalLink>
          <span className="text-slate-300 dark:text-slate-700">&middot;</span>
          <AppLegalLink slug="send2me" href="/aou" newTab className="hover:text-slate-900 dark:hover:text-white transition-colors">
            AOU
          </AppLegalLink>
        </nav>
      </footer>
    </main>
  );
}
