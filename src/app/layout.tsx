import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Pliant, Reddit_Sans } from "next/font/google";
import { PortfolioLoader } from "@/components/motion/PortfolioLoader";
import { ToastProvider } from "@/components/ui/toast";
import { loadPortfolioData } from "@/lib/db/portfolio-repo";
import {
  DEFAULT_OG_IMAGE,
  buildHomeJsonLd,
  buildRouteMetadata,
} from "@/lib/seo/portfolio-seo";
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
  const title =
    siteSettings.seoTitle || "Gaurav Patil — Full Stack & Systems Engineer";
  const description =
    siteSettings.seoDescription ||
    "Full Stack Software Engineer & Systems Developer building fast Next.js web platforms, native Rust & Tauri desktop utilities, and reliable cloud backends.";
  const ogImage = siteSettings.ogImage || DEFAULT_OG_IMAGE;

  return {
    ...buildRouteMetadata({
      title,
      description,
      path: "/",
      ogImage,
      ogAlt: "Gaurav Patil — Full Stack & Systems Engineer",
    }),
    metadataBase: SITE_URL,
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "any" },
        { url: "/icon.svg", type: "image/svg+xml" },
        { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
        { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      ],
      apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const homeJsonLd = JSON.stringify(buildHomeJsonLd());

  return (
    <html
      lang="en"
      className={`${pliant.variable} ${redditSans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: homeJsonLd }}
        />
        <ToastProvider>
          <PortfolioLoader />
          {children}
        </ToastProvider>
      </body>
    </html>
  );
}
