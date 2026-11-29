import type { Metadata, Viewport } from "next";
import React from "react";

export const revalidate = false;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: "#6366F1",
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://send2me.apps.gauravpatil.site"),
  title: {
    default: "Send2Me | Direct P2P File Transfer & Live Folder Sync",
    template: "%s | Send2Me",
  },
  description:
    "Direct peer-to-peer file transfers up to 10GB and live folder sync across devices built by Gaurav Patil using Rust, Tauri v2, Iroh QUIC, and WebRTC.",
  keywords: [
    "Send2Me",
    "P2P file transfer",
    "peer to peer file sharing Windows",
    "Rust Tauri file transfer",
    "WebRTC direct transfer",
    "send2me.eu.cc",
    "Gaurav Patil",
  ],
  alternates: {
    canonical: "https://send2me.apps.gauravpatil.site",
  },
  openGraph: {
    title: "Send2Me — Direct P2P File Transfer & Live Folder Sync",
    description:
      "Fast, private peer-to-peer file sharing and folder sync built in Rust, Tauri, and WebRTC by Gaurav Patil.",
    url: "https://send2me.apps.gauravpatil.site",
    siteName: "Send2Me",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "https://gauravpatil.site/og-image.png",
        width: 1200,
        height: 630,
        alt: "Send2Me — Direct P2P File Transfer & Sync by Gaurav Patil",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Send2Me — Direct P2P File Transfer & Sync",
    description:
      "Send files up to 10GB directly peer-to-peer with zero cloud storage. Built by Gaurav Patil.",
    images: ["https://gauravpatil.site/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

const send2meJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://send2me.apps.gauravpatil.site/#website",
      url: "https://send2me.apps.gauravpatil.site",
      name: "Send2Me",
      publisher: {
        "@type": "Person",
        name: "Gaurav Patil",
        url: "https://gauravpatil.site",
      },
    },
    {
      "@type": "SoftwareApplication",
      "@id": "https://send2me.apps.gauravpatil.site/#software",
      name: "Send2Me",
      url: "https://send2me.apps.gauravpatil.site",
      sameAs: "https://send2me.eu.cc",
      downloadUrl: "https://gphost.eu.cc/raw/send2me-desktop",
      softwareVersion: "0.0.1",
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Windows 10, Windows 11, Web",
      isAccessibleForFree: true,
      codeRepository: "https://github.com/AspiringWebGaurav/send2me-rust-app",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      description:
        "Direct peer-to-peer file transfers up to 10GB and live folder sync across devices with zero cloud storage.",
      author: {
        "@type": "Person",
        name: "Gaurav Patil",
        url: "https://gauravpatil.site",
      },
    },
  ],
};

export default function Send2MeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-[100dvh] w-full bg-slate-50 dark:bg-[#030712] text-slate-900 dark:text-zinc-100 selection:bg-indigo-500 selection:text-white touch-manipulation [-webkit-tap-highlight-color:transparent]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(send2meJsonLd) }}
      />
      {children}
    </div>
  );
}
