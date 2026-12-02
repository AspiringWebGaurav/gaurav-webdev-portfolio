"use client";

import React from "react";
import {
  BatteryCharging,
  Lock,
  PlugZap,
  ShieldCheck,
  Zap,
  Download,
  ArrowRight,
  SlidersHorizontal,
} from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { EcosystemLink } from "@/components/ui/EcosystemLink";
import { Spotlight } from "@/components/ui/Spotlight";

export interface BleMarketingLayerProps {
  onOpenDownload?: () => void;
  desktopDownloadUrl?: string;
}

export default function BleMarketingLayer({
  onOpenDownload,
  desktopDownloadUrl = "https://gphost.eu.cc/raw/hHXVijJBwWML",
}: BleMarketingLayerProps = {}) {
  return (
    <div
      data-portal="ble"
      className="relative w-full h-full max-h-dvh flex flex-col justify-between overflow-hidden select-none"
    >
      {/* Ambient Spotlight for emerald glow in dark mode */}
      <div className="pointer-events-none select-none hidden dark:block">
        <Spotlight
          className="-top-24 left-1/3 h-[90vh] w-[70vw]"
          fill="#10b981"
        />
      </div>

      {/* MOBILE VIEW (Strict 100dvh, Single View, Zero Scroll) */}
      <div className="flex md:hidden h-full max-h-dvh w-full flex-col justify-between overflow-hidden p-3.5 relative z-10">
        <header className="w-full h-8 flex items-center justify-between shrink-0 bg-transparent">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-emerald-600 dark:bg-emerald-500 flex items-center justify-center text-white shadow-xs">
              <Lock className="w-3.5 h-3.5" />
            </div>
            <span className="font-sans text-[20px] font-black text-zinc-950 dark:text-zinc-50 tracking-[-0.03em] leading-none">
              BLE
            </span>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/how-to-use"
              target="_blank"
              rel="noopener noreferrer"
              className="px-2 py-1 rounded-lg text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors"
            >
              Docs
            </a>
            <ThemeToggle variant="inline" className="w-7 h-7 shrink-0" />
            <button
              onClick={onOpenDownload}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold shadow-xs active:scale-95 transition-all cursor-pointer"
            >
              <Download className="w-3 h-3" />
              <span>Download</span>
            </button>
          </div>
        </header>

        <div className="shrink-0 text-center pt-1">
          <h1 className="text-xl font-black tracking-tight text-zinc-950 dark:text-zinc-50 leading-tight">
            <span>Lock at 60%.</span>{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-teal-500 to-cyan-600 dark:from-emerald-400 dark:via-teal-300 dark:to-cyan-300">
              Protect Battery.
            </span>
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400 text-[11px] mt-1 px-2 leading-relaxed">
            Stops your plugged-in laptop from sitting at 100% all day. Instant system-tray control with zero OEM bloat.
          </p>
        </div>

        {/* Mobile App Flyout Preview */}
        <div className="flex-1 min-h-0 flex flex-col justify-center my-2">
          <div className="w-full rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3 shadow-md flex flex-col gap-2.5">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-100 dark:border-zinc-900">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Lock className="w-3.5 h-3.5" />
                </div>
                <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                  BLE <span className="text-zinc-400 font-medium">v0.0.1</span>
                </span>
              </div>
              <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-400" />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-3 flex flex-col justify-between">
                <div className="text-3xl font-black tracking-tight text-zinc-950 dark:text-zinc-50 leading-none">
                  86<span className="text-sm text-zinc-400 font-bold ml-0.5">%</span>
                </div>
                <div className="flex items-center gap-1 text-[10px] font-medium text-zinc-500 dark:text-zinc-400 mt-2">
                  <PlugZap className="w-3 h-3 text-emerald-500" />
                  <span>Plugged In · 0W</span>
                </div>
              </div>

              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 flex flex-col items-center justify-center gap-1.5">
                <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xs">
                  <Lock className="w-4 h-4" />
                </div>
                <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                  Locked · 60%
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="shrink-0 space-y-2 pb-1">
          <div className="flex items-center gap-2">
            <a
              href={desktopDownloadUrl}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-sm active:scale-[0.98] transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download BleSetup.exe</span>
            </a>
          </div>
          <div className="flex items-center justify-between text-[10px] text-zinc-500 dark:text-zinc-400 px-1">
            <span>Windows 10/11 (x64) · 7.57 MB</span>
            <div className="flex items-center gap-2.5">
              <a href="/terms" className="hover:text-emerald-500">Terms</a>
              <a href="/privacy" className="hover:text-emerald-500">Privacy</a>
              <a href="/aou" className="hover:text-emerald-500">AOU</a>
            </div>
          </div>
        </div>
      </div>

      {/* DESKTOP VIEW (Strict 100dvh, Single View, Zero Scroll, Edge-to-Edge Chrome) */}
      <div className="hidden md:flex flex-col justify-between h-full max-h-dvh w-full relative z-10">
        {/* Top Bar (Edge-to-Edge) */}
        <header className="w-full px-6 lg:px-8 h-14 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-600 dark:bg-emerald-500 flex items-center justify-center text-white shadow-sm">
              <Lock className="w-4 h-4" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-sans text-xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">
                BLE
              </span>
              <span className="font-mono text-xs text-zinc-400">v0.0.1</span>
            </div>
          </div>

          <nav className="flex items-center gap-4 text-xs font-medium text-zinc-600 dark:text-zinc-300">
            <a href="/how-to-use" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
              How to Use
            </a>
            <a
              href="https://github.com/AspiringWebGaurav/ble"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
            >
              GitHub
            </a>
            <EcosystemLink
              href="https://apps.gauravpatil.site"
              className="text-xs hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
            >
              All Apps
            </EcosystemLink>
            <ThemeToggle variant="inline" className="w-8 h-8" />
            <button
              onClick={onOpenDownload}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-sm active:scale-95 transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>
          </nav>
        </header>

        {/* Center Hero Split */}
        <main className="w-full max-w-6xl xl:max-w-7xl mx-auto px-6 lg:px-10 grid grid-cols-12 gap-8 items-center my-auto py-4">
          <div className="col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
              <BatteryCharging className="w-3.5 h-3.5" />
              <span>Windows 10/11 · Native Rust System-Tray Engine</span>
            </div>

            <h1 className="text-4xl lg:text-5xl font-black tracking-tight text-zinc-950 dark:text-zinc-50 leading-[1.08]">
              Lock at 60%.{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-teal-500 to-cyan-600 dark:from-emerald-400 dark:via-teal-300 dark:to-cyan-300">
                Save Your Battery.
              </span>
            </h1>

            <p className="text-sm lg:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-xl">
              Keeping your laptop plugged in at 100% degrades lithium-ion cells fast. BLE talks directly to your hardware battery controller from the Windows system tray—no 500 MB OEM bloatware, no telemetry, zero lag.
            </p>

            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/60 p-3">
                <Lock className="w-4 h-4 text-emerald-500 mb-1.5" />
                <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">60% / 1–90% Lock</div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">Hardware charge cap</div>
              </div>
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/60 p-3">
                <Zap className="w-4 h-4 text-emerald-500 mb-1.5" />
                <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">AC Power Bypass</div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">Live 0W &amp; voltage</div>
              </div>
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/60 p-3">
                <ShieldCheck className="w-4 h-4 text-emerald-500 mb-1.5" />
                <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">100% Local</div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">Zero telemetry</div>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                onClick={onOpenDownload}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold shadow-md shadow-emerald-600/20 active:scale-95 transition-all cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download for Windows</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href={desktopDownloadUrl}
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:border-emerald-500/50 bg-white/80 dark:bg-zinc-900/60 text-xs font-semibold text-zinc-700 dark:text-zinc-200 transition-colors"
              >
                <span>Direct BleSetup.exe (7.57 MB)</span>
              </a>
            </div>
          </div>

          {/* Right Live Flyout Preview Card */}
          <div className="col-span-6 flex justify-center">
            <div className="w-full max-w-[400px] rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                    <Lock className="w-3 h-3" />
                  </div>
                  <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    BLE <span className="text-zinc-400 font-medium">v0.0.1</span>
                  </span>
                </div>
                <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full font-semibold">
                  System Tray Flyout
                </span>
              </div>

              <div className="p-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-4 flex flex-col justify-between min-h-[120px]">
                  <div className="text-4xl font-black tracking-tight text-zinc-950 dark:text-zinc-50 leading-none">
                    86<span className="text-lg text-zinc-400 font-bold ml-0.5">%</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    <PlugZap className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Plugged In</span>
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 flex flex-col items-center justify-center gap-2 min-h-[120px]">
                  <div className="w-11 h-11 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-sm">
                    <Lock className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    Locked · 60%
                  </span>
                </div>
              </div>

              <div className="px-4 py-2.5 border-t border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/60 dark:bg-zinc-900/40 grid grid-cols-3 gap-2 text-center">
                <div>
                  <div className="text-[10px] text-zinc-400">Battery Health</div>
                  <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100 font-mono">85%</div>
                </div>
                <div>
                  <div className="text-[10px] text-zinc-400">Power Flow</div>
                  <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100 font-mono">0W · Bypass</div>
                </div>
                <div>
                  <div className="text-[10px] text-zinc-400">Voltage</div>
                  <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100 font-mono">12.27V</div>
                </div>
              </div>
            </div>
          </div>
        </main>

        {/* Footer (Edge-to-Edge) */}
        <footer className="w-full px-6 lg:px-8 py-3 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 border-t border-zinc-200/70 dark:border-zinc-800/70 shrink-0">
          <span>Gaurav Patil · BLE (Battery Lock Engine)</span>
          <div className="flex items-center gap-5">
            <a href="/terms" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">Terms</a>
            <a href="/privacy" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">Privacy</a>
            <a href="/aou" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">AOU</a>
            <a href="/how-to-use" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">Docs</a>
          </div>
        </footer>
      </div>
    </div>
  );
}
