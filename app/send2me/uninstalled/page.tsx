import type { Metadata } from "next";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Uninstalled | Send2Me",
  description: "Send2Me was uninstalled. You can reinstall anytime or use send2me.eu.cc in your browser.",
  robots: {
    index: false,
    follow: false,
  },
  openGraph: {
    title: "Uninstalled | Send2Me",
    description: "Send2Me has been removed from your computer. Reinstall anytime.",
    url: "https://send2me.apps.gauravpatil.site/uninstalled",
    siteName: "Send2Me",
    locale: "en_US",
    type: "website",
  },
};

export default function Send2MeUninstalledPage() {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-6 text-center select-none bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 font-sans antialiased">
      <a
        href="https://send2me.apps.gauravpatil.site"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-3 mb-6 group cursor-pointer"
        title="Send2Me"
      >
        <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white shadow-xs flex items-center justify-center font-extrabold text-sm shrink-0 group-hover:scale-105 transition-transform">
          S2M
        </div>
        <span className="text-2xl sm:text-[26px] font-medium tracking-tight text-zinc-900 dark:text-zinc-100">
          Send2Me
        </span>
      </a>

      <h1 className="text-2xl sm:text-3xl md:text-[34px] font-normal tracking-tight text-zinc-900 dark:text-zinc-100 leading-tight mb-3 max-w-4xl">
        Send2Me was uninstalled.
      </h1>

      <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 font-normal leading-relaxed mb-6 sm:mb-8 max-w-xl">
        The app has been removed from your computer.{" "}
        <a
          href="https://send2me.apps.gauravpatil.site"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 hover:underline font-normal whitespace-nowrap"
        >
          Click here
        </a>{" "}
        to reinstall anytime, or transfer directly in your browser at{" "}
        <a
          href="https://send2me.eu.cc"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 hover:underline font-normal whitespace-nowrap"
        >
          send2me.eu.cc
        </a>
        .
      </p>

      <nav
        aria-label="Footer Navigation"
        className="flex items-center justify-center gap-5 sm:gap-6 text-sm font-normal text-blue-600 dark:text-blue-400"
      >
        <a
          href="https://send2me.apps.gauravpatil.site/docs"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:underline"
        >
          Docs
        </a>
        <span className="text-zinc-300 dark:text-zinc-700 select-none px-1" aria-hidden="true">
          |
        </span>
        <a
          href="https://send2me.apps.gauravpatil.site"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:underline"
        >
          Desktop Portal
        </a>
        <span className="text-zinc-300 dark:text-zinc-700 select-none px-1" aria-hidden="true">
          |
        </span>
        <a
          href="https://send2me.eu.cc"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:underline"
        >
          Web App
        </a>
        <span className="text-zinc-300 dark:text-zinc-700 select-none px-1" aria-hidden="true">
          |
        </span>
        <a
          href="https://gauravpatil.site"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:underline"
        >
          Portfolio
        </a>
      </nav>
    </div>
  );
}
