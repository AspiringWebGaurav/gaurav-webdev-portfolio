import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Pliant, Reddit_Sans } from "next/font/google";
import { PortfolioLoader } from "@/components/motion/PortfolioLoader";
import { loadPortfolioData } from "@/lib/db/portfolio-repo";
import "./globals.css";

const pliant = Pliant({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-display",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["system-ui", "sans-serif"],
});

const redditSans = Reddit_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

function resolveSiteUrl(): URL {
  const raw = process.env.APP_URL?.trim() || process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (raw) {
    try {
      return new URL(raw);
    } catch {
      // fall through to default
    }
  }
  return new URL("https://gauravpatil.site");
}

const SITE_URL = resolveSiteUrl();

export async function generateMetadata(): Promise<Metadata> {
  const { siteSettings } = await loadPortfolioData();
  const title = siteSettings.seoTitle || "Gaurav Patil — Full Stack & Systems Engineer";
  const description =
    siteSettings.seoDescription ||
    "Full Stack Software Engineer & Systems Developer building fast Next.js web platforms, native Rust & Tauri desktop utilities, and reliable cloud backends.";
  const ogImage = siteSettings.ogImage || "/og-image.png";

  return {
    metadataBase: SITE_URL,
    title,
    description,
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "any" },
        { url: "/icon.svg", type: "image/svg+xml" },
        { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
        { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      ],
      apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    },
    openGraph: {
      type: "website",
      title,
      description,
      url: SITE_URL.toString(),
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: "Gaurav Patil Portfolio Preview",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${pliant.variable} ${redditSans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body>
        <PortfolioLoader />
        {children}
      </body>
    </html>
  );
}
