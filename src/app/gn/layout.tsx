import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { JetBrains_Mono } from "next/font/google";
import Script from "next/script";
import {
  buildGnJsonLd,
  buildRouteMetadata,
} from "@/lib/seo/portfolio-seo";
import "./gn.css";

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jetbrains-mono",
  display: "block",
  preload: true,
  adjustFontFallback: true,
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = buildRouteMetadata({
  title: "GN Console — Gaurav Newsletter",
  description:
    "Quiet, single-owner newsletter dispatch console crafted by Gaurav Patil. Zero ads, zero trackers, and adaptive 3G/4G/Wi-Fi edge rendering.",
  path: "/gn",
  keywords: ["Gaurav Newsletter", "GN Console", "Newsletter Console"],
  ogAlt: "Gaurav Patil — GN Console",
});

export default async function GnLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const rawTheme = cookieStore.get("gn_console_theme")?.value;
  const initialTheme =
    rawTheme === "light" || rawTheme === "dark" ? rawTheme : "paper";

  return (
    <div
      data-gn-scope=""
      data-theme={initialTheme}
      className={`${jetbrainsMono.variable} min-h-dvh w-full overflow-x-clip`}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(buildGnJsonLd()),
        }}
      />
      <Script id="gn-lock-guard" strategy="beforeInteractive">
        {`try{var d=JSON.parse(localStorage.getItem("gn_gate_lockout_v1")||"null");if(d&&d.lockedUntil>Date.now()){document.documentElement.dataset.gnGateLocked="1"}}catch(e){}`}
      </Script>
      {children}
    </div>
  );
}
