"use client";

import React, { useEffect, useState } from "react";
import { FaArrowRight, FaDownload, FaLayerGroup } from "react-icons/fa6";
import { useTheme } from "@/lib/theme";
import { getSubdomainUrl } from "@/lib/theme/navigation";
import { writeThemeCookieSync } from "@/lib/theme/cookie";

interface EcosystemAppCard {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  platform: string;
  downloadUrl: string;
  downloadFilename: string | null;
  androidDownloadUrl?: string;
  androidDownloadFilename?: string;
}

const ECOSYSTEM_APPS: EcosystemAppCard[] = [
  {
    slug: "downex",
    name: "Downex",
    tagline: "Windows Download Manager",
    description:
      "Multi-connection desktop download manager built in Rust & Tauri with browser extension integration and silent atomic OTA updates.",
    platform: "Windows 10/11 x64",
    downloadUrl: "https://gphost.eu.cc/raw/downex-desktop?stream=true",
    downloadFilename: "DownexSetup.exe",
  },
  {
    slug: "send2me",
    name: "Send2Me",
    tagline: "Direct P2P Transfer & Live Folder Sync",
    description:
      "Fast, 100% private direct peer-to-peer file transfer and live folder sync across devices with zero cloud bottlenecks.",
    platform: "Windows 10/11 x64",
    downloadUrl: "https://gphost.eu.cc/raw/send2me-desktop",
    downloadFilename: "Send2MeSetup.exe",
  },
  {
    slug: "cp",
    name: "CP",
    tagline: "Copy. Paste. Faster.",
    description:
      "Lightweight native Windows clipboard & productivity engine built in Rust—instant startup, zero bloatware, and clean tray integration.",
    platform: "Windows 10/11 x64",
    downloadUrl: "https://gphost.eu.cc/raw/cp-desktop",
    downloadFilename: "cpsetup.exe",
  },
  {
    slug: "ble",
    name: "BLE",
    tagline: "Protect Battery. Save Your Battery.",
    description:
      "Talks directly to your laptop hardware battery controller from the Windows system tray—no 500 MB OEM bloatware, no telemetry.",
    platform: "Windows 10/11 x64",
    downloadUrl: "https://gphost.eu.cc/raw/ble-desktop",
    downloadFilename: "BleSetup.exe",
  },
  {
    slug: "sm",
    name: "ScheduleMe",
    tagline: "Smart Windows Scheduler & Power Companion",
    description:
      "Clean, distraction-free Windows scheduler and automated power companion with instant startup and silent binary handoff.",
    platform: "Windows 10/11 x64",
    downloadUrl: "https://gphost.eu.cc/raw/scheduleme-desktop",
    downloadFilename: "SmSetup.exe",
  },
  {
    slug: "gpn",
    name: "GPN",
    tagline: "Gaurav Personal Notes",
    description:
      "Fast, private personal notes across Windows, Android, and Web—designed for instant capture and clean synchronization.",
    platform: "Windows, Android & Web",
    downloadUrl: "https://gphost.eu.cc/raw/gpn-desktop",
    downloadFilename: "GpnSetup.exe",
    androidDownloadUrl: "https://gphost.eu.cc/raw/gpn-android",
    androidDownloadFilename: "gpn-base-v0.0.0.apk",
  },
  {
    slug: "sc",
    name: "SC",
    tagline: "Instant Screen Capture. Zero SSD Wear.",
    description:
      "Ultra-lightweight pure Rust & Win32 Windows screen capture utility. Captures 100% in RAM to clipboard with Ctrl+Shift+G.",
    platform: "Windows 10/11 x64",
    downloadUrl: "https://gphost.eu.cc/raw/sc-desktop",
    downloadFilename: "scsetup.exe",
  },
  {
    slug: "gsi",
    name: "GSI",
    tagline: "Live Network Speed & Daily Data Usage",
    description:
      "Ultra-lightweight Windows 11 taskbar speed indicator & daily data tracker built in Rust & Direct2D—left of the tray arrow, zero idle RAM, and zero SSD wear.",
    platform: "Windows 10/11 x64",
    downloadUrl: "https://gphost.eu.cc/raw/gsi-desktop",
    downloadFilename: "gsi-setup.exe",
  },
];

export const EcosystemAppsSection = () => {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const resolveLink = (rawUrl: string) =>
    mounted ? getSubdomainUrl(rawUrl, resolvedTheme) : rawUrl;

  return (
    <section className="py-16 sm:py-20" id="ecosystem-apps">
      <div className="flex flex-col items-center text-center">
        <h2 className="heading">
          Gaurav Patil{" "}
          <span className="text-[#7C3AED] dark:text-purple">Ecosystem Apps</span>
        </h2>
        <p className="mt-2.5 max-w-xl text-xs sm:text-sm font-normal text-slate-600 dark:text-neutral-400">
          Lightweight native desktop and cross-platform tools built for speed,
          privacy, and zero bloatware.
        </p>
        <a
          href={resolveLink("https://gpops.eu.cc/apps")}
          target="_blank"
          rel="noopener noreferrer"
          suppressHydrationWarning
          onClick={() => writeThemeCookieSync(resolvedTheme)}
          className="group mt-4 inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/90 px-3.5 py-1 text-[11px] sm:text-xs font-medium text-slate-700 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#7C3AED]/40 hover:text-[#7C3AED] dark:border-white/15 dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:border-purple/50 dark:hover:text-purple"
        >
          <span>Open Full Apps Directory</span>
          <FaArrowRight className="h-2.5 w-2.5 transition-transform duration-200 group-hover:translate-x-0.5" />
        </a>
      </div>

      <div className="mt-8 sm:mt-10 grid grid-cols-1 gap-3.5 sm:gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ECOSYSTEM_APPS.map((app) => {
          const downloadPageHref = resolveLink(
            `https://gpops.eu.cc/apps/${app.slug}`
          );
          return (
            <div
              key={app.slug}
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white/90 p-4 sm:p-4.5 shadow-2xs backdrop-blur-sm transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-[#7C3AED]/40 hover:shadow-md hover:shadow-[#7C3AED]/10 dark:border-white/[0.08] dark:bg-[#0B0F1A]/85 dark:hover:border-purple/40 dark:hover:shadow-purple/10"
            >
              {/* Subtle ambient top-right glow on hover */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-10 -right-10 h-24 w-24 rounded-full bg-[#7C3AED]/10 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100 dark:bg-purple/15"
              />

              <div className="relative">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50/90 transition-colors duration-200 group-hover:border-[#7C3AED]/30 group-hover:bg-[#7C3AED]/5 dark:border-white/10 dark:bg-white/[0.05] dark:group-hover:border-purple/30 dark:group-hover:bg-purple/10">
                      <FaLayerGroup className="h-3.5 w-3.5 text-[#7C3AED] dark:text-purple" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm sm:text-[15px] font-semibold tracking-tight text-slate-900 dark:text-white">
                        {app.name}
                      </h3>
                      <p className="truncate text-[11px] font-normal text-slate-500 dark:text-neutral-400">
                        {app.tagline}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 whitespace-nowrap rounded-full border border-slate-200/80 bg-slate-100/80 px-2 py-0.5 text-[10px] font-mono font-normal text-slate-600 dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-300">
                    {app.platform}
                  </span>
                </div>

                <p className="mt-3 text-xs leading-relaxed font-normal text-slate-600 dark:text-neutral-300 line-clamp-2">
                  {app.description}
                </p>
              </div>

              <div className="relative mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-white/[0.08] gap-2">
                <a
                  href={downloadPageHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  suppressHydrationWarning
                  onClick={() => writeThemeCookieSync(resolvedTheme)}
                  className="group/link inline-flex items-center gap-1 text-[11px] sm:text-xs font-medium text-[#7C3AED] transition-colors hover:text-[#6D28D9] dark:text-purple dark:hover:text-[#CBACF9] whitespace-nowrap"
                >
                  <span>Download Page</span>
                  <FaArrowRight className="h-2.5 w-2.5 transition-transform duration-200 group-hover/link:translate-x-0.5" />
                </a>

                <div className="flex items-center gap-1.5">
                  <a
                    href={app.downloadUrl}
                    download={app.downloadFilename || undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-slate-200/90 bg-slate-50/90 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-medium text-slate-700 transition-all duration-200 hover:border-slate-300 hover:bg-slate-100 dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-200 dark:hover:border-white/20 dark:hover:bg-white/10 whitespace-nowrap"
                  >
                    <FaDownload className="h-2.5 w-2.5" />
                    <span>{app.downloadFilename || "Download"}</span>
                  </a>
                  {app.androidDownloadUrl && (
                    <a
                      href={app.androidDownloadUrl}
                      download={app.androidDownloadFilename || "app.apk"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full border border-emerald-200/90 bg-emerald-50/90 px-2 py-0.5 text-[10px] sm:text-[11px] font-medium text-emerald-700 transition-all duration-200 hover:border-emerald-300 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20 whitespace-nowrap"
                    >
                      <FaDownload className="h-2.5 w-2.5" />
                      <span>APK</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
