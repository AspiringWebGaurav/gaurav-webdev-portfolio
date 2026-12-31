import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { JetBrains_Mono } from "next/font/google";
import Script from "next/script";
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

export const metadata: Metadata = {
  metadataBase: new URL("https://gauravpatil.site"),
  title: "GN Console — Gaurav Newsletter",
  description:
    "Quiet, single-owner newsletter dispatch console crafted by Gaurav Patil. Zero ads, zero trackers, instant 1-click unsubscribe, and adaptive edge delivery.",
  keywords: [
    "Gaurav Patil",
    "Gaurav Newsletter",
    "GN Console",
    "newsletter console",
    "Cloudflare Workers",
    "Next.js",
  ],
  authors: [{ name: "Gaurav Patil", url: "https://gauravpatil.site" }],
  creator: "Gaurav Patil",
  publisher: "Gaurav Patil",
  alternates: {
    canonical: "/gn",
  },
  openGraph: {
    type: "website",
    url: "https://gauravpatil.site/gn",
    siteName: "Gaurav Patil",
    title: "GN Console — Gaurav Newsletter",
    description:
      "Quiet, single-owner newsletter dispatch console crafted by Gaurav Patil. Zero ads, zero trackers, and adaptive 3G/4G/Wi-Fi edge rendering.",
    images: [
      {
        url: "/brand/gp-avatar-512.png",
        width: 512,
        height: 512,
        alt: "Gaurav Patil — GN Console",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "GN Console — Gaurav Newsletter",
    description:
      "Quiet, single-owner newsletter dispatch console crafted by Gaurav Patil. Zero ads, zero trackers, and adaptive edge rendering.",
    images: ["/brand/gp-avatar-512.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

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
      <Script id="gn-lock-guard" strategy="beforeInteractive">
        {`try{var d=JSON.parse(localStorage.getItem("gn_gate_lockout_v1")||"null");if(d&&d.lockedUntil>Date.now()){document.documentElement.dataset.gnGateLocked="1"}}catch(e){}`}
      </Script>
      {children}
    </div>
  );
}
