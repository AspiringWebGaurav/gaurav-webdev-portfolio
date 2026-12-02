"use client";

import React, { useState, useEffect } from "react";
import {
  ShieldCheck,
  ArrowLeft,
  Copy,
  Check,
  Lock,
  ExternalLink,
  CheckCircle2,
  Eye,
  EyeOff,
  Download,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { PcSuiteBundleLink } from "@/components/hub/PcSuiteBundleLink";
import { EcosystemLink } from "@/components/ui/EcosystemLink";
import BleMarketingLayer from "./BleMarketingLayer";

interface BleClientProps {
  desktopDownloadUrl: string;
  desktopShareUrl: string;
}

type BleView = "marketing" | "download";

const BLE_SHA256_CHECKSUM =
  "bcbdd97bf536fec01431cb1cd7a3683e94bf6adf24b7de7a4a0995484e837ffc";

export default function BleClient({
  desktopDownloadUrl,
  desktopShareUrl,
}: BleClientProps) {
  const [view, setView] = useState<BleView>("marketing");
  const [copiedHash, setCopiedHash] = useState(false);
  const [showHash, setShowHash] = useState(false);

  const openDownloadView = () => {
    setView("download");
    if (typeof window !== "undefined") {
      window.history.pushState(null, "", "#download");
    }
  };

  const openMarketingView = () => {
    setView("marketing");
    if (typeof window !== "undefined") {
      window.history.pushState(null, "", window.location.pathname);
    }
  };

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-portal", "ble");
    }

    if (typeof window !== "undefined") {
      const syncViewFromUrl = () => {
        const hash = window.location.hash;
        const search = window.location.search;
        if (
          hash === "#download" ||
          search.includes("view=download") ||
          search.includes("tab=download")
        ) {
          setView("download");
        } else {
          setView("marketing");
        }
      };

      syncViewFromUrl();
      window.addEventListener("popstate", syncViewFromUrl);
      return () => window.removeEventListener("popstate", syncViewFromUrl);
    }
  }, []);

  const copyChecksum = async () => {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(BLE_SHA256_CHECKSUM);
        setCopiedHash(true);
        setTimeout(() => setCopiedHash(false), 2000);
      }
    } catch {
      // Fallback
    }
  };

  return (
    <div
      data-portal="ble"
      className="relative w-full h-dvh max-h-dvh overflow-hidden bg-[#fafafa] dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 select-none font-sans antialiased transition-colors duration-300"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.4] dark:opacity-[0.22]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgba(16,185,129,0.22) 1px, transparent 0)",
          backgroundSize: "24px 24px",
        }}
      />

      <AnimatePresence mode="wait">
        {view === "marketing" ? (
          <motion.div
            key="ble-marketing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="w-full h-full"
          >
            <BleMarketingLayer
              onOpenDownload={openDownloadView}
              desktopDownloadUrl={desktopDownloadUrl}
            />
          </motion.div>
        ) : (
          <motion.div
            key="ble-download"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 w-full h-full max-w-3xl mx-auto px-5 py-6 flex flex-col justify-between"
          >
            <header className="flex items-center justify-between">
              <button
                onClick={openMarketingView}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold hover:border-emerald-500/50 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
              <div className="flex items-center gap-2.5">
                <EcosystemLink
                  href="https://apps.gauravpatil.site"
                  className="text-xs hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                >
                  All Apps
                </EcosystemLink>
                <ThemeToggle variant="inline" className="w-8 h-8" />
              </div>
            </header>

            <main className="my-auto rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 shadow-xl space-y-5">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <h1 className="text-lg font-black tracking-tight">
                      BLE (Battery Lock Engine) · v0.0.1 Base
                    </h1>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Windows 10 / 11 (x64) · Native Installer (`BleSetup.exe` · 7.57 MB)
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Direct R2 CDN</span>
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <a
                  href={desktopDownloadUrl}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold shadow-md shadow-emerald-600/20 transition-all"
                >
                  <Download className="w-4 h-4" />
                  <span>Download BleSetup.exe (v0.0.1)</span>
                </a>
                <a
                  href={desktopShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:border-emerald-500/50 text-xs font-semibold transition-colors"
                >
                  <span>GPHost Mirror</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <PcSuiteBundleLink className="justify-start" />

              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-700 dark:text-zinc-200">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                    <span>SHA-256 Checksum (`BleSetup.exe`)</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowHash((v) => !v)}
                      className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                      title={showHash ? "Hide checksum" : "Show checksum"}
                    >
                      {showHash ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={copyChecksum}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 cursor-pointer"
                    >
                      {copiedHash ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedHash ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                </div>
                <div className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 break-all">
                  {showHash
                    ? BLE_SHA256_CHECKSUM
                    : `${BLE_SHA256_CHECKSUM.slice(0, 16)}••••••••••••••••••••••••••••••••${BLE_SHA256_CHECKSUM.slice(-16)}`}
                </div>
              </div>
            </main>

            <footer className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>Gaurav Patil · BLE</span>
              <div className="flex items-center gap-4">
                <a href="/terms" className="hover:text-emerald-500">Terms</a>
                <a href="/privacy" className="hover:text-emerald-500">Privacy</a>
                <a href="/aou" className="hover:text-emerald-500">AOU</a>
                <a href="/how-to-use" className="hover:text-emerald-500">How to Use</a>
              </div>
            </footer>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
