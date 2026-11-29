"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Menu, X } from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export interface AppLegalNavItem {
  label: string;
  href: string;
  matchPaths?: string[];
}

export interface AppLegalExternalLink {
  label: string;
  href: string;
  isMailto?: boolean;
}

export type AppLegalSlug = "sm" | "gpn" | "send2me";

export interface AppLegalPreset {
  slug: AppLegalSlug;
  portal: string;
  brandName: string;
  footerSummary: string;
  navItems: AppLegalNavItem[];
  externalLinks: AppLegalExternalLink[];
}

const APP_PRESETS: Record<AppLegalSlug, AppLegalPreset> = {
  sm: {
    slug: "sm",
    portal: "sm",
    brandName: "ScheduleMe",
    footerSummary: "Lightweight Windows Power Scheduler",
    navItems: [
      { label: "How to Use", href: "/how-to-use", matchPaths: ["/how-to-use", "/docs"] },
      { label: "Terms", href: "/terms", matchPaths: ["/terms"] },
      { label: "Privacy", href: "/privacy", matchPaths: ["/privacy"] },
      { label: "AOU", href: "/aou", matchPaths: ["/aou"] },
    ],
    externalLinks: [
      { label: "Contact", href: "mailto:hello@gauravpatil.site", isMailto: true },
    ],
  },
  gpn: {
    slug: "gpn",
    portal: "gpn",
    brandName: "GPN Notes",
    footerSummary: "Private Local-First Desktop Notes",
    navItems: [
      { label: "How to Use", href: "/how-to-use", matchPaths: ["/how-to-use", "/docs"] },
      { label: "Terms", href: "/terms", matchPaths: ["/terms"] },
      { label: "Privacy", href: "/privacy", matchPaths: ["/privacy"] },
      { label: "AOU", href: "/aou", matchPaths: ["/aou"] },
    ],
    externalLinks: [
      { label: "Web App", href: "https://gpnotes.eu.cc" },
      { label: "Contact", href: "mailto:hello@gauravpatil.site", isMailto: true },
    ],
  },
  send2me: {
    slug: "send2me",
    portal: "send2me",
    brandName: "Send2Me",
    footerSummary: "Direct P2P File Transfer & Live Folder Sync",
    navItems: [
      { label: "How to Use", href: "/how-to-use", matchPaths: ["/how-to-use", "/docs"] },
      { label: "Terms", href: "/terms", matchPaths: ["/terms"] },
      { label: "Privacy", href: "/privacy", matchPaths: ["/privacy"] },
      { label: "AOU", href: "/aou", matchPaths: ["/aou"] },
    ],
    externalLinks: [
      { label: "Web App", href: "https://send2me.eu.cc" },
      { label: "Contact", href: "mailto:hello@gauravpatil.site", isMailto: true },
    ],
  },
};

export function resolveAppLegalHref(pathname: string, slug: AppLegalSlug, href: string): string {
  const isPathPrefixed = pathname === `/${slug}` || pathname.startsWith(`/${slug}/`);
  if (!isPathPrefixed) return href;
  return href === "/" ? `/${slug}` : `/${slug}${href}`;
}

export function AppLegalLink({
  slug,
  href,
  newTab = false,
  children,
  className = "text-zinc-950 dark:text-zinc-50 underline underline-offset-4 hover:text-emerald-600 dark:hover:text-emerald-400",
}: {
  slug: AppLegalSlug;
  href: string;
  newTab?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  const pathname = usePathname() || "";
  const resolved = resolveAppLegalHref(pathname, slug, href);
  return (
    <Link
      href={resolved}
      prefetch={false}
      target={newTab ? "_blank" : undefined}
      rel={newTab ? "noopener noreferrer" : undefined}
      className={className}
    >
      {children}
    </Link>
  );
}

interface AppLegalLayoutProps {
  app: AppLegalSlug;
  title: string;
  lastUpdated: string;
  children: React.ReactNode;
}

export default function AppLegalLayout({
  app,
  title,
  lastUpdated,
  children,
}: AppLegalLayoutProps) {
  const preset = APP_PRESETS[app];
  const pathname = usePathname() || "";
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const resolveHref = (href: string) => resolveAppLegalHref(pathname, preset.slug, href);

  const isNavItemActive = (item: AppLegalNavItem) => {
    const candidates = item.matchPaths ?? [item.href];
    return candidates.some(
      (candidate) =>
        pathname === candidate ||
        pathname === `/${preset.slug}${candidate}` ||
        pathname.startsWith(`${candidate}/`) ||
        pathname.startsWith(`/${preset.slug}${candidate}/`)
    );
  };

  const handleHashFocus = useCallback(() => {
    const hash = window.location.hash?.slice(1);
    if (!hash) return;
    const target = document.getElementById(hash);
    if (!target) return;

    requestAnimationFrame(() => {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      if (!target.hasAttribute("tabindex")) {
        target.setAttribute("tabindex", "-1");
      }
      target.focus({ preventScroll: true });
    });
  }, []);

  useEffect(() => {
    const timer = setTimeout(handleHashFocus, 100);
    window.addEventListener("hashchange", handleHashFocus);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("hashchange", handleHashFocus);
    };
  }, [handleHashFocus, pathname]);

  return (
    <div
      data-portal={preset.portal}
      className="min-h-screen bg-white dark:bg-[#0c0d0f] text-zinc-900 dark:text-zinc-100 font-sans antialiased selection:bg-emerald-500/20 selection:text-emerald-800 dark:selection:text-emerald-300"
    >
      {/* Minimal OpenAI-style Sticky Top Nav (matches DownexLegalLayout & CpLegalLayout) */}
      <header className="sticky top-0 z-40 w-full border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/95 dark:bg-[#0c0d0f]/95 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-6 sm:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Link
              href={resolveHref("/")}
              prefetch={false}
              className="font-extrabold text-[15px] tracking-tight text-zinc-950 dark:text-zinc-50 hover:opacity-80 transition-opacity shrink-0"
            >
              {preset.brandName}
            </Link>
            <span className="hidden sm:inline-block h-3.5 w-px bg-zinc-200 dark:bg-zinc-800" />
            <Link
              href={resolveHref("/")}
              prefetch={false}
              className="hidden sm:inline-flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>Back to App</span>
            </Link>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <nav className="hidden md:flex items-center gap-1 text-[13px]">
              {preset.navItems.map((item) => {
                const active = isNavItemActive(item);
                return (
                  <Link
                    key={item.href}
                    href={resolveHref(item.href)}
                    prefetch={false}
                    className={`px-3 py-1.5 rounded-xs transition-colors ${
                      active
                        ? "text-zinc-950 dark:text-zinc-50 font-semibold"
                        : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="h-3.5 w-px bg-zinc-200 dark:bg-zinc-800 hidden md:block" />

            <ThemeToggle variant="inline" className="w-8 h-8" />

            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-1.5 rounded text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0c0d0f] px-6 py-3 space-y-1">
            {preset.navItems.map((item) => {
              const active = isNavItemActive(item);
              return (
                <Link
                  key={item.href}
                  href={resolveHref(item.href)}
                  prefetch={false}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-2 py-1.5 text-sm ${
                    active
                      ? "font-semibold text-zinc-950 dark:text-zinc-50"
                      : "text-zinc-600 dark:text-zinc-400"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href={resolveHref("/")}
              prefetch={false}
              onClick={() => setMobileMenuOpen(false)}
              className="block px-2 py-1.5 text-xs text-zinc-500 pt-2 border-t border-zinc-100 dark:border-zinc-900"
            >
              &larr; Back to App
            </Link>
          </div>
        )}
      </header>

      {/* Main Centered Reading Column */}
      <main className="max-w-3xl mx-auto px-6 py-12 sm:py-16">
        <header className="mb-10 sm:mb-12">
          <p className="text-[13px] text-zinc-500 dark:text-zinc-400 font-sans mb-3">
            Published: {lastUpdated}
          </p>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-[-0.03em] text-zinc-950 dark:text-zinc-50 leading-[1.15]">
            {title}
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-3 font-sans">
            Effective: {lastUpdated}
          </p>
        </header>

        <div className="space-y-8 text-[15px] sm:text-[16px] leading-[1.75] text-zinc-800 dark:text-zinc-200 font-sans">
          {children}
        </div>
      </main>

      {/* Minimal Footer */}
      <footer className="mt-20 border-t border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-[#0c0d0f]">
        <div className="max-w-3xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500 dark:text-zinc-400 font-sans">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-zinc-900 dark:text-zinc-100">
              {preset.brandName}
            </span>
            <span>&bull;</span>
            <span>{preset.footerSummary}</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {preset.navItems.map((item) => (
              <Link
                key={item.href}
                href={resolveHref(item.href)}
                prefetch={false}
                className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
              >
                {item.label}
              </Link>
            ))}
            {preset.externalLinks.map((ext) => (
              <a
                key={ext.label}
                href={ext.href}
                target={ext.isMailto ? undefined : "_blank"}
                rel={ext.isMailto ? undefined : "noopener noreferrer"}
                className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
              >
                {ext.label}
              </a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
