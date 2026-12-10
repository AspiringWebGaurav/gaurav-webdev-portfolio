"use client";

import * as React from "react";
import Link from "next/link";
import { Mail, Plus } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { ShinyButton } from "@/components/ui/shiny-button";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// At least 44px tall wherever a finger taps it (Tailwind v3.4 compatible)
const tap =
  "max-md:inline-flex max-md:min-h-11 max-md:items-center [@media(pointer:coarse)]:inline-flex [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:items-center";
const serif = "var(--font-display, var(--font-serif, ui-serif, Georgia, serif))";

export type FooterLinkItem = {
  label: string;
  href: string;
  external?: boolean;
  onClick?: () => void;
};

export type FooterColumn = {
  title: string;
  links: FooterLinkItem[];
};

export type FooterStatusTone = "operational" | "degraded" | "outage" | "maintenance";

export interface WordmarkFooterProps extends React.HTMLAttributes<HTMLElement> {
  /** The product/brand name: the wordmark top left and the large name at the bottom. */
  name: string;
  /** The name in the © line. */
  legalName?: string;
  year: number;
  description?: string;
  email?: string;
  /** A short status line next to a dot, such as "All systems normal". */
  status?: string;
  /** Optional internal route for the status indicator (e.g. "/status"). */
  statusHref?: string;
  /** Visual tone for the status indicator dot. */
  statusTone?: FooterStatusTone;
  /** Optional compact live telemetry metadata (e.g. "10/10 live · 24ms"). */
  statusMeta?: string;
  /** What screen readers call the footer navigation. */
  navLabel?: string;
  columns: FooterColumn[];
  /** A small link at the end of the bottom line. */
  credit?: { label: string; href: string };
  /** Optional slot for social icon buttons in the bottom bar. */
  socialSlot?: React.ReactNode;
}

function FooterNavLink({
  item,
  className,
}: {
  item: FooterLinkItem;
  className: string;
}) {
  const isInternalRoute =
    item.href.startsWith("/") && !item.href.startsWith("//") && !item.external;

  if (isInternalRoute) {
    return (
      <Link
        href={item.href}
        prefetch={false}
        onClick={item.onClick}
        className={className}
      >
        {item.label}
      </Link>
    );
  }

  return (
    <a
      href={item.href}
      target={item.external ? "_blank" : undefined}
      rel={item.external ? "noopener noreferrer" : undefined}
      suppressHydrationWarning
      onClick={item.onClick}
      className={className}
    >
      {item.label}
    </a>
  );
}

/**
 * A footer with a short description, link columns that fold on phones, and the brand name set large,
 * fading into the background.
 */
export function WordmarkFooter({
  name,
  legalName,
  year,
  description,
  email,
  status,
  statusHref,
  statusTone = "operational",
  statusMeta,
  navLabel = "Footer",
  columns,
  credit,
  socialSlot,
  className,
  ...props
}: WordmarkFooterProps) {
  const statusDotClass =
    statusTone === "outage"
      ? "bg-rose-500 dark:bg-rose-400"
      : statusTone === "degraded"
        ? "bg-amber-500 dark:bg-amber-400"
        : statusTone === "maintenance"
          ? "bg-sky-500 dark:bg-sky-400"
          : "bg-emerald-500 dark:bg-emerald-400";
  return (
    <footer
      className={cn(
        "relative left-1/2 w-screen -translate-x-1/2 overflow-hidden bg-background text-foreground",
        className
      )}
      {...props}
    >
      <div className="grid w-full gap-12 px-5 pt-16 pb-10 max-md:gap-6 max-md:pt-12 max-md:pb-6 sm:px-10 md:grid-cols-12 lg:px-16">
        <div className={cn(columns.length >= 4 ? "md:col-span-4" : "md:col-span-5")}>
          <span
            className="block text-[25px] leading-none tracking-[-0.02em]"
            style={{ fontFamily: serif, fontWeight: 380 }}
          >
            {name}
          </span>
          {description && (
            <p className="mt-4 max-w-[320px] text-[14px] leading-[22px] text-muted-foreground">
              {description}
            </p>
          )}
          {status && (
            statusHref ? (
              <ShinyButton
                href={statusHref}
                prefetch={false}
                target="_blank"
                rel="noopener noreferrer"
                tone={statusTone}
                size="sm"
                className="group mt-6 px-3 py-1 font-normal max-md:min-h-11 [@media(pointer:coarse)]:min-h-11"
                aria-label={`System status: ${status}${statusMeta ? ` (${statusMeta})` : ""}`}
              >
                <span className="relative flex size-1.5 shrink-0" aria-hidden="true">
                  <span
                    className={cn(
                      "absolute inline-flex h-full w-full animate-ping rounded-full opacity-70 motion-reduce:hidden",
                      statusDotClass
                    )}
                  />
                  <span className={cn("relative inline-flex size-1.5 rounded-full", statusDotClass)} />
                </span>
                <span className="text-[13px] tracking-[-0.01em]">{status}</span>
                {statusMeta && (
                  <span className="font-mono text-[11px] opacity-55 tabular-nums">
                    {statusMeta}
                  </span>
                )}
                <span
                  aria-hidden="true"
                  className="text-[11px] opacity-45 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:opacity-90"
                >
                  →
                </span>
              </ShinyButton>
            ) : (
              <p className="mt-6 inline-flex items-center gap-2 text-[13px] text-muted-foreground">
                <span
                  className={cn("size-2 rounded-full", statusDotClass)}
                  aria-hidden="true"
                />
                {status}
              </p>
            )
          )}
        </div>

        {/* Tablet & Desktop: responsive 2-4 column grid */}
        <nav
          aria-label={navLabel}
          className={cn(
            "grid grid-cols-2 gap-8 max-md:hidden",
            columns.length >= 4
              ? "md:col-span-8 md:col-start-5 lg:col-span-7 lg:col-start-6 lg:grid-cols-4 lg:gap-6"
              : "md:col-span-6 md:col-start-7 lg:grid-cols-3"
          )}
        >
          {columns.map((col) => (
            <div key={col.title}>
              <p className="font-mono text-[11px] tracking-[0.14em] text-muted-foreground/80 uppercase">
                {col.title}
              </p>
              <ul className="mt-4 grid gap-2.5 [@media(pointer:coarse)]:mt-2 [@media(pointer:coarse)]:gap-0">
                {col.links.map((l) => (
                  <li key={`${col.title}-${l.label}`}>
                    <FooterNavLink
                      item={l}
                      className={cn(
                        "text-[14px] text-muted-foreground transition-colors hover:text-foreground",
                        tap
                      )}
                    />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {/* Mobile (< md): each column folds away; tap a heading to open it */}
        <nav aria-label={navLabel} className="-mx-4 grid gap-1 md:hidden">
          {columns.map((col) => (
            <details
              key={col.title}
              className="group rounded-2xl open:bg-foreground/[0.03]"
            >
              <summary className="flex h-14 cursor-pointer list-none items-center justify-between px-4 [&::-webkit-details-marker]:hidden">
                <span className="font-mono text-[12px] tracking-[0.14em] text-muted-foreground uppercase">
                  {col.title}
                </span>
                <Plus
                  className="size-4 text-muted-foreground/80 transition-transform duration-300 group-open:rotate-45 motion-reduce:transition-none"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </summary>
              <ul className="px-4 pb-3">
                {col.links.map((l) => (
                  <li key={`${col.title}-${l.label}`}>
                    <FooterNavLink
                      item={l}
                      className="block py-3 text-[15px] text-muted-foreground transition-colors hover:text-foreground"
                    />
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </nav>
      </div>

      {/* Bottom meta bar: copyright, email, optional credit, and social links */}
      <div className="flex w-full flex-col gap-4 px-5 pb-8 text-[13px] text-muted-foreground/80 sm:px-10 md:flex-row md:items-center md:justify-between lg:px-16">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-6">
          <p className="font-mono tabular-nums">
            © {year} {legalName ?? name}
          </p>
          {email && (
            <a
              href={`mailto:${email}`}
              className={cn(
                "group inline-flex items-center gap-1.5 hover:text-foreground transition-colors",
                tap
              )}
            >
              <Mail
                className="size-3.5 shrink-0 text-[#7C3AED] dark:text-[#CBACF9] transition-transform duration-200 group-hover:scale-110"
                aria-hidden="true"
              />
              <span>{email}</span>
            </a>
          )}
          {credit && (
            <a
              href={credit.href}
              target="_blank"
              rel="noopener noreferrer"
              className={cn("hover:text-foreground transition-colors", tap)}
            >
              {credit.label}
            </a>
          )}
        </div>
        {socialSlot && (
          <div className="flex items-center justify-start md:justify-end">
            {socialSlot}
          </div>
        )}
      </div>

      {/* The brand name, set large and fading into the background */}
      <p
        aria-hidden="true"
        className="pointer-events-none -mb-[0.18em] w-full whitespace-nowrap px-2 text-center text-[clamp(44px,14.5vw,260px)] leading-[0.9] tracking-[-0.04em] text-transparent select-none [background-clip:text] [-webkit-background-clip:text] [background-image:linear-gradient(to_bottom,color-mix(in_oklab,hsl(var(--primary))_32%,transparent),transparent_85%)] max-sm:text-[14.2vw]"
        style={{ fontFamily: serif, fontWeight: 340 }}
      >
        {name}
      </p>
    </footer>
  );
}

export default WordmarkFooter;
