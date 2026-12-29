"use client";

import { useSyncExternalStore, type PointerEvent } from "react";
import { usePathname } from "next/navigation";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import { NewTabLink } from "@/components/ui/new-tab-link";
import { UpdateControl } from "@/components/update-control";
import { SITE_META } from "@/data/portfolio";

const QUICK_LINKS = [
  { label: "Featured Systems", href: "/#projects" },
  { label: "Experience & Process", href: "/#experience" },
  { label: "Start a Conversation", href: "/#contact" },
];

export function NotFoundView() {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();

  const pointerX = useMotionValue(0.5);
  const pointerY = useMotionValue(0.45);
  const spotlightX = useMotionValue(50);
  const spotlightY = useMotionValue(42);

  const spotlightBg = useMotionTemplate`radial-gradient(640px circle at ${spotlightX}% ${spotlightY}%, rgba(255, 77, 31, 0.13), transparent 62%)`;

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    pointerX.set(nx);
    pointerY.set(ny);
    spotlightX.set(nx * 100);
    spotlightY.set(ny * 100);
  };

  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const missingPath = hydrated && pathname && pathname !== "/" ? pathname : null;

  return (
    <div
      onPointerMove={handlePointerMove}
      className="relative flex h-dvh w-full flex-col overflow-hidden bg-[#141414] text-[#ece6d8]"
    >
      {/* Subtle architectural hairline grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(236,230,216,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(236,230,216,0.14) 1px, transparent 1px)",
          backgroundSize: "clamp(48px, 6vw, 88px) clamp(48px, 6vw, 88px)",
          maskImage:
            "radial-gradient(ellipse 80% 72% at 50% 48%, #000 35%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 80% 72% at 50% 48%, #000 35%, transparent 100%)",
        }}
      />

      {/* Pointer-tracking Aceternity spotlight */}
      {!prefersReducedMotion ? (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: spotlightBg }}
        />
      ) : null}

      {/* Compact single-row top bar — edge to edge */}
      <header className="relative z-10 w-full shrink-0 border-b border-[#2c2a27]/80 bg-[#141414]/80 backdrop-blur-md">
        <div className="flex w-full items-center justify-between gap-2 px-4 py-2 sm:px-6 sm:py-2.5 lg:px-8">
          <NewTabLink
            href="/"
            className="inline-flex min-h-[40px] min-w-0 items-center gap-2 text-[#ece6d8] transition-opacity hover:opacity-85"
          >
            <img
              src={SITE_META.logo}
              alt=""
              width={28}
              height={28}
              className="h-7 w-7 shrink-0 rounded-full"
            />
            <span className="truncate font-display text-xs font-extrabold uppercase tracking-[0.04em] sm:text-sm">
              {SITE_META.name}
            </span>
          </NewTabLink>

          <nav
            aria-label="Utility navigation"
            className="flex shrink-0 items-center gap-1 sm:gap-2"
          >
            <NewTabLink
              href="/"
              className="hidden min-h-[40px] items-center rounded-full px-3 text-xs font-medium text-[#a7a194] transition-colors hover:text-[#ece6d8] sm:inline-flex"
            >
              Portfolio
            </NewTabLink>
            <NewTabLink
              href="/projects"
              className="inline-flex min-h-[40px] items-center rounded-full px-3 text-xs font-medium text-[#a7a194] transition-colors hover:text-[#ece6d8]"
            >
              Projects
            </NewTabLink>
            <NewTabLink
              href="/#contact"
              className="inline-flex min-h-[40px] items-center rounded-full border border-[#2c2a27] px-3.5 text-xs font-semibold text-[#ece6d8] transition-colors hover:border-[#ff4d1f]/70 hover:text-[#ff4d1f]"
            >
              Contact
            </NewTabLink>
          </nav>
        </div>
      </header>

      {/* Main single-viewport editorial centerpiece */}
      <main className="relative z-10 flex min-h-0 w-full flex-1 flex-col justify-center px-4 py-4 sm:px-8 sm:py-6 lg:px-14">
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto flex w-full max-w-[1440px] flex-col gap-5 sm:gap-7"
        >
          <div className="grid w-full grid-cols-1 items-end gap-5 border-t border-b border-[#2c2a27]/90 py-5 sm:py-8 lg:grid-cols-12 lg:gap-10 lg:py-10">
            <div className="min-w-0 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-[#ff4d1f]">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#ff4d1f]" />
                <span className="font-mono uppercase tracking-[0.14em]">
                  HTTP 404
                </span>
                {missingPath ? (
                  <span className="max-w-[220px] truncate rounded-full border border-[#2c2a27] bg-[#1a1917]/80 px-2.5 py-0.5 font-mono text-[10.5px] text-[#a7a194] sm:max-w-xs">
                    {missingPath}
                  </span>
                ) : null}
              </div>

              <p
                aria-hidden="true"
                className="mt-2 select-none font-display font-black leading-[0.82] tracking-[-0.045em] text-[#ff4d1f]"
                style={{ fontSize: "clamp(4.4rem, min(19vw, 28vh), 14rem)" }}
              >
                404
              </p>

              <h1
                className="mt-2 font-display font-extrabold uppercase leading-[0.94] tracking-[-0.025em] text-[#ece6d8]"
                style={{ fontSize: "clamp(1.65rem, min(4.6vw, 7vh), 3.6rem)" }}
              >
                Page not found
              </h1>
            </div>

            <div className="flex min-w-0 flex-col gap-4 sm:gap-5 lg:col-span-5 lg:pb-1">
              <p className="max-w-md text-sm leading-relaxed text-[#a7a194] sm:text-[15px]">
                This address doesn&apos;t match a live page on the portfolio. Jump back
                home or open the full project archive in a new tab.
              </p>

              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                <NewTabLink
                  href="/"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#ff4d1f] px-5 text-xs font-semibold uppercase tracking-[0.06em] text-[#141414] transition-transform hover:scale-[1.02] active:scale-[0.99] sm:px-6"
                >
                  Back to portfolio
                </NewTabLink>
                <NewTabLink
                  href="/projects"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#2c2a27] bg-[#141414]/60 px-5 text-xs font-medium uppercase tracking-[0.06em] text-[#ece6d8] transition-colors hover:border-[#ff4d1f]/70 hover:text-[#ff4d1f] sm:px-6"
                >
                  View all projects
                </NewTabLink>
              </div>
            </div>
          </div>

          {/* Compact single-row quick-jump links */}
          <div className="grid w-full grid-cols-1 gap-1.5 sm:grid-cols-3 sm:gap-6">
            {QUICK_LINKS.map((item) => (
              <NewTabLink
                key={item.href}
                href={item.href}
                className="group flex min-h-[38px] items-center justify-between border-b border-[#2c2a27]/80 py-2 text-xs text-[#ece6d8] transition-colors hover:border-[#ff4d1f] hover:text-[#ff4d1f] sm:min-h-[42px] sm:text-sm"
              >
                <span className="truncate">{item.label}</span>
                <span
                  aria-hidden="true"
                  className="ml-2 shrink-0 font-mono text-[11px] text-[#a7a194] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#ff4d1f]"
                >
                  ↗
                </span>
              </NewTabLink>
            ))}
          </div>
        </motion.div>
      </main>

      {/* Compact single-row pinned footer — edge to edge, keeping the slim V0.0.1 capsule */}
      <footer className="relative z-10 w-full shrink-0 border-t border-[#2c2a27]/80 bg-[#141414]/85 backdrop-blur-md">
        <div className="grid w-full grid-cols-1 items-center gap-2 px-4 py-2.5 sm:grid-cols-[1fr_auto_1fr] sm:px-6 sm:py-3 lg:px-8">
          <p className="hidden truncate font-mono text-[11px] text-[#a7a194] sm:block">
            {SITE_META.copyright}
          </p>

          <div className="flex justify-center min-w-0">
            <UpdateControl otaConfigured={false} compact />
          </div>

          <div className="hidden items-center justify-end gap-4 font-mono text-[11px] text-[#a7a194] sm:flex">
            <NewTabLink href="/?view=terms" className="transition-colors hover:text-[#ece6d8]">
              Terms
            </NewTabLink>
            <NewTabLink href="/?view=privacy" className="transition-colors hover:text-[#ece6d8]">
              Privacy
            </NewTabLink>
            <NewTabLink href="/?view=security" className="transition-colors hover:text-[#ece6d8]">
              Security
            </NewTabLink>
          </div>
        </div>
      </footer>
    </div>
  );
}
