import type { Metadata, Viewport } from "next";
import React from "react";

export const revalidate = false;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: "#10B981",
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://ble.apps.gauravpatil.site"),
  title: {
    default: "BLE | Battery Lock Engine — Windows 60% Charge Limit & Live Health",
    template: "%s | BLE",
  },
  description:
    "Minimalist Windows battery charge-limit and live health system-tray flyout by Gaurav Patil. Lock laptop charging at 60% with zero bloat and zero telemetry.",
  alternates: {
    canonical: "https://ble.apps.gauravpatil.site",
  },
  openGraph: {
    title: "BLE — Battery Lock Engine for Windows",
    description:
      "Keep your laptop battery locked at 60% (or custom 1–90%) right from the Windows system tray. Instant, lightweight, and 100% local.",
    url: "https://ble.apps.gauravpatil.site",
    siteName: "BLE (Battery Lock Engine)",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "https://gauravpatil.site/og-image.png",
        width: 1200,
        height: 630,
        alt: "BLE — Battery Lock Engine for Windows by Gaurav Patil",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "BLE — Battery Lock Engine for Windows",
    description:
      "Lock Windows laptop charging at 60% and monitor live battery health from the system tray with zero bloat.",
    images: ["https://gauravpatil.site/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

const bleJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://ble.apps.gauravpatil.site/#website",
      url: "https://ble.apps.gauravpatil.site",
      name: "BLE (Battery Lock Engine)",
      publisher: {
        "@type": "Person",
        name: "Gaurav Patil",
        url: "https://gauravpatil.site",
      },
    },
    {
      "@type": "SoftwareApplication",
      "@id": "https://ble.apps.gauravpatil.site/#software",
      name: "BLE (Battery Lock Engine)",
      alternateName: "Battery Lock Engine",
      url: "https://ble.apps.gauravpatil.site",
      downloadUrl: "https://gphost.eu.cc/raw/hHXVijJBwWML",
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Windows 10, Windows 11",
      softwareVersion: "0.0.1",
      isAccessibleForFree: true,
      codeRepository: "https://github.com/AspiringWebGaurav/ble",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      description:
        "Minimalist Windows system-tray utility for hardware battery charge-limit locking (60% / 1–90%) and live battery health diagnostics with zero telemetry.",
      author: {
        "@type": "Person",
        name: "Gaurav Patil",
        url: "https://gauravpatil.site",
      },
    },
  ],
};

export default function BleLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(bleJsonLd) }}
      />
      {children}
    </>
  );
}
