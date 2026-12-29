import type { ReactNode } from "react";
import { NewTabLink } from "@/components/ui/new-tab-link";
import { PortfolioFooter } from "@/components/sections/PortfolioFooter";
import { SITE_META } from "@/data/portfolio";

interface FullPageShellProps {
  eyebrow?: string;
  children: ReactNode;
  otaConfigured?: boolean;
}

/**
 * Full-webpage editorial shell used by utility/status routes (404, error, admin)
 * so they never render as floating centered card boxes and always include a
 * responsive top header and the real portfolio footer.
 */
export function FullPageShell({
  eyebrow,
  children,
  otaConfigured = false,
}: FullPageShellProps) {
  return (
    <div id="opening" className="flex min-h-dvh w-full flex-col overflow-x-clip bg-[#141414] text-[#ece6d8]">
      <header className="sticky top-0 z-30 w-full border-b border-[#2c2a27]/80 bg-[#141414]/92 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8 lg:px-14">
          <NewTabLink
            href="/"
            className="inline-flex min-h-[44px] min-w-0 items-center gap-2.5 text-[#ece6d8] transition-opacity hover:opacity-85"
          >
            <img
              src={SITE_META.logo}
              alt=""
              width={32}
              height={32}
              className="h-8 w-8 shrink-0 rounded-full"
            />
            <span className="truncate font-display text-sm font-extrabold uppercase tracking-[0.04em] sm:text-base">
              {SITE_META.name}
            </span>
          </NewTabLink>

          <nav
            aria-label="Utility navigation"
            className="flex flex-wrap items-center gap-1.5 sm:gap-2"
          >
            <NewTabLink
              href="/"
              className="inline-flex min-h-[44px] items-center rounded-full px-3.5 text-xs font-medium text-[#a7a194] transition-colors hover:text-[#ece6d8]"
            >
              Portfolio
            </NewTabLink>
            <NewTabLink
              href="/projects"
              className="inline-flex min-h-[44px] items-center rounded-full px-3.5 text-xs font-medium text-[#a7a194] transition-colors hover:text-[#ece6d8]"
            >
              Projects
            </NewTabLink>
            <NewTabLink
              href="/#contact"
              className="inline-flex min-h-[44px] items-center rounded-full border border-[#2c2a27] px-4 text-xs font-semibold text-[#ece6d8] transition-colors hover:border-[#ff4d1f]/70 hover:text-[#ff4d1f]"
            >
              Get in touch
            </NewTabLink>
          </nav>
        </div>
      </header>

      <main className="flex w-full flex-1 flex-col">
        <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-center px-4 py-14 sm:px-8 sm:py-20 lg:px-14 lg:py-24">
          {eyebrow ? (
            <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.14em] text-[#ff4d1f] sm:text-xs">
              {eyebrow}
            </p>
          ) : null}
          {children}
        </div>
      </main>

      <PortfolioFooter otaConfigured={otaConfigured} crossPageLinks />
    </div>
  );
}
