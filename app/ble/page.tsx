import type { Metadata } from "next";
import BleClient from "./BleClient";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Download BLE | Battery Lock Engine for Windows",
  description:
    "Lock your Windows laptop battery at 60% (or custom 1–90%) with live wattage, voltage, and health diagnostics right from the system tray.",
  alternates: {
    canonical: "https://ble.apps.gauravpatil.site",
  },
  openGraph: {
    title: "Download BLE — Battery Lock Engine for Windows",
    description:
      "Protect your laptop battery from 100% desk-charge stress. Instant tray flyout, wake-up lock enforcement, and zero bloat.",
    url: "https://ble.apps.gauravpatil.site",
    siteName: "BLE (Battery Lock Engine)",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Download BLE — Battery Lock Engine for Windows",
    description:
      "Lock laptop charging at 60% on Windows with zero OEM bloat.",
  },
};

// Permanent Base v0.0.1 Installer on GPHost (Cloudflare R2 Global CDN)
// Zero Vercel serverless quota consumption — direct 307 CDN stream
const baseDesktopDownloadUrl = (
  process.env.NEXT_PUBLIC_BLE_DOWNLOAD_URL ||
  "https://gphost.eu.cc/raw/hHXVijJBwWML"
).split("?")[0];

const baseDesktopShareUrl = (
  process.env.NEXT_PUBLIC_BLE_SHARE_URL ||
  "https://gphost.eu.cc/f/hHXVijJBwWML"
).split("?")[0];

export default function BleDownloadPage() {
  return (
    <BleClient
      desktopDownloadUrl={baseDesktopDownloadUrl}
      desktopShareUrl={baseDesktopShareUrl}
    />
  );
}
