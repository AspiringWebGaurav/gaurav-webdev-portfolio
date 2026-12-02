"use client";

import React from "react";
import { HubShell, type HubCardItem } from "@/components/hub/HubShell";
import { PcSuiteBundleLink } from "@/components/hub/PcSuiteBundleLink";

const PC_APPS: HubCardItem[] = [
  {
    id: "downex",
    title: "Downex",
    hostLabel: "downex.apps",
    fullHost: "downex.apps.gauravpatil.site",
    href: "https://downex.apps.gauravpatil.site",
    external: true,
    subtitle: "High-Speed Download Manager",
    description:
      "Fast Windows download manager with 32-connection acceleration, Chromium browser catch, and silent background updates.",
    ctaLabel: "Open Downex",
    tone: "violet",
    status: {
      label: "Live · v0.0.1",
      state: "live",
    },
    features: ["Tauri v2", "32x Threads", "Auto Catch"],
    icon: (
      <img
        src="/brand/downex-logo.png"
        alt="Downex"
        className="w-5 h-5 sm:w-6 sm:h-6 object-contain rounded"
      />
    ),
  },
  {
    id: "cp",
    title: "CP Engine",
    hostLabel: "cp.apps",
    fullHost: "cp.apps.gauravpatil.site",
    href: "https://cp.apps.gauravpatil.site",
    external: true,
    subtitle: "Win32 Explorer Accelerator",
    description:
      "Native Windows Explorer accelerator. Intercepts Ctrl+C / Ctrl+V and streams files through 4MB unbuffered IOCP workers.",
    ctaLabel: "Open CP Engine",
    tone: "emerald",
    status: {
      label: "Live · v0.0.1",
      state: "live",
    },
    features: ["Win32 Native", "4MB IOCP", "Zero Freeze"],
    icon: (
      <img
        src="/brand/cp-icon.png"
        alt="CP Engine"
        className="w-5 h-5 sm:w-6 sm:h-6 object-contain rounded"
      />
    ),
  },
  {
    id: "ble",
    title: "BLE",
    hostLabel: "ble.apps",
    fullHost: "ble.apps.gauravpatil.site",
    href: "https://ble.apps.gauravpatil.site",
    external: true,
    subtitle: "Battery Lock Engine",
    description:
      "Minimalist Windows system-tray utility that locks laptop charging at 60% (or custom 1–90%) and monitors live battery health with zero bloat.",
    ctaLabel: "Open BLE",
    tone: "emerald",
    status: {
      label: "Live · v0.0.1",
      state: "live",
    },
    features: ["60% Lock", "System Tray", "Zero Bloat"],
    icon: (
      <img
        src="/brand/ble-logo.png"
        alt="BLE"
        className="w-5 h-5 sm:w-6 sm:h-6 object-contain rounded"
      />
    ),
  },
  {
    id: "sm",
    title: "ScheduleMe",
    hostLabel: "sm.apps",
    fullHost: "sm.apps.gauravpatil.site",
    href: "https://sm.apps.gauravpatil.site",
    external: true,
    subtitle: "Windows Power Scheduler",
    description:
      "Lightweight Windows automation tool that lives in the tray, starts cleanly with Windows, and runs timed power actions.",
    ctaLabel: "Open ScheduleMe",
    tone: "amber",
    status: {
      label: "Live · v0.0.1",
      state: "live",
    },
    features: ["System Tray", "Auto-Start", "Zero Overhead"],
    icon: (
      <img
        src="/brand/scheduleme-icon.svg"
        alt="ScheduleMe"
        className="w-5 h-5 sm:w-6 sm:h-6 object-contain rounded"
      />
    ),
  },
  {
    id: "gpn",
    title: "GPN Notes",
    hostLabel: "gpn.apps",
    fullHost: "gpn.apps.gauravpatil.site",
    href: "https://gpn.apps.gauravpatil.site",
    external: true,
    subtitle: "Encrypted Local-First Notes",
    description:
      "Private encrypted personal notes with real-time peer sync, offline SQLite storage, and rich TipTap editing.",
    ctaLabel: "Open GPN Notes",
    tone: "cyan",
    status: {
      label: "Live · v0.0.1",
      state: "live",
    },
    features: ["Windows & Web", "Yjs CRDT", "E2EE SQLite"],
    icon: (
      <img
        src="/brand/gpn-logo.svg"
        alt="GPN Notes"
        className="w-5 h-5 sm:w-6 sm:h-6 object-contain rounded"
      />
    ),
  },
  {
    id: "send2me",
    title: "Send2Me",
    hostLabel: "s2m.apps",
    fullHost: "s2m.apps.gauravpatil.site",
    href: "https://s2m.apps.gauravpatil.site",
    external: true,
    subtitle: "Direct P2P Transfer & Sync",
    description:
      "Direct peer-to-peer file transfers up to 10GB and live folder sync across devices with zero cloud storage.",
    ctaLabel: "Open Send2Me",
    tone: "indigo",
    status: {
      label: "Live · v0.0.1",
      state: "live",
    },
    features: ["Rust + Tauri", "10GB P2P", "Live Sync"],
    icon: (
      <img
        src="/brand/send2me-logo.png"
        alt="Send2Me"
        className="w-5 h-5 sm:w-6 sm:h-6 object-contain rounded"
      />
    ),
  },
];

export default function AppsHubPage() {
  return (
    <HubShell
      portalId="apps-hub"
      sectionLabel="Apps"
      subtitle="Windows Native & Local-First Software"
      heroEyebrow="PC Software & Utilities"
      heroTitle={
        <>
          Built for Windows.{" "}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-600 via-indigo-500 to-cyan-500 dark:from-violet-400 dark:via-indigo-300 dark:to-cyan-300">
            Zero Bloat.
          </span>
        </>
      }
      heroDescription="Native Rust, Tauri, and Win32 tools crafted for speed, offline privacy, and quiet system integration."
      heroExtra={<PcSuiteBundleLink className="mt-3" />}
      secondaryNav={{
        label: "Services",
        url: "https://services.gauravpatil.site",
      }}
      spotlightFill="#8b5cf6"
      items={PC_APPS}
      columns={3}
      scrollable
      footerLabel="PC Apps & Tools Suite"
      footerLinks={[
        { label: "pc suite (.exe)", url: "https://gphost.eu.cc/raw/WkL2sDK3iGCD" },
        { label: "services", url: "https://services.gauravpatil.site" },
        { label: "resume", url: "https://resume.services.gauravpatil.site" },
        { label: "contact", url: "https://contact.services.gauravpatil.site" },
        { label: "talk", url: "https://talk.services.gauravpatil.site", noFollow: true },
      ]}
    />
  );
}
