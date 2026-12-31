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
  title: "GN Console — Gaurav Newsletter",
  description: "Gaurav Newsletter console for composing and issuing emails.",
  robots: { index: false, follow: false },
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
