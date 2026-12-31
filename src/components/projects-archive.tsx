"use client";

import { useDeferredValue, useMemo, useRef, useState } from "react";
import { NewTabLink } from "@/components/ui/new-tab-link";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
} from "motion/react";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { SmartMedia } from "@/components/ui/smart-media";
import {
  ECOSYSTEM_APPS,
  FEATURED_SYSTEMS,
  PUBLISHED_CATALOG,
  SITE_META,
  type CatalogEntry,
  type EcosystemAppItem,
  type FeaturedSystem,
} from "@/data/portfolio";

type FilterKey = "all" | "web" | "desktop" | "catalog";

function ArrowIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 12 12 4M5.5 4H12v6.5" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 shrink-0 text-[#a7a194]"
      aria-hidden="true"
    >
      <circle cx="7" cy="7" r="4.5" />
      <path d="m10.5 10.5 3 3" />
    </svg>
  );
}

function normalize(value: string) {
  return value.trim().toLowerCase();
}

export function ProjectsArchive({
  featuredSystems = FEATURED_SYSTEMS,
  ecosystemApps = ECOSYSTEM_APPS,
  publishedCatalog = PUBLISHED_CATALOG,
}: {
  featuredSystems?: FeaturedSystem[];
  ecosystemApps?: EcosystemAppItem[];
  publishedCatalog?: CatalogEntry[];
} = {}) {
  const TOTAL_SYSTEMS =
    featuredSystems.length + ecosystemApps.length + publishedCatalog.length;

  const FILTERS: { id: FilterKey; label: string; count: number }[] = [
    { id: "all", label: "All Systems", count: TOTAL_SYSTEMS },
    { id: "web", label: "Web Platforms", count: featuredSystems.length },
    { id: "desktop", label: "Desktop & Edge", count: ecosystemApps.length },
    { id: "catalog", label: "Systems Catalog", count: publishedCatalog.length },
  ];

  const [filter, setFilter] = useState<FilterKey>("all");
  const [query, setQuery] = useState("");
  const [isAutoHidden, setIsAutoHidden] = useState(false);

  const prefersReducedMotion = useReducedMotion();
  const { scrollY, scrollYProgress } = useScroll();
  const springProgress = useSpring(scrollYProgress, {
    stiffness: 280,
    damping: 32,
    restDelta: 0.001,
  });
  const activeProgress = prefersReducedMotion ? scrollYProgress : springProgress;

  const prevYRef = useRef(0);
  const directionAnchorYRef = useRef(0);
  const isInteractingRef = useRef(false);

  useMotionValueEvent(scrollY, "change", (latest) => {
    const prevY = prevYRef.current;
    prevYRef.current = latest;

    const nearBottom =
      typeof document !== "undefined" &&
      latest + window.innerHeight >= document.documentElement.scrollHeight - 120;

    if (latest <= 120 || nearBottom || isInteractingRef.current) {
      directionAnchorYRef.current = latest;
      setIsAutoHidden(false);
      return;
    }

    const deltaFromAnchor = latest - directionAnchorYRef.current;
    if (deltaFromAnchor >= 12) {
      directionAnchorYRef.current = latest;
      setIsAutoHidden(true);
    } else if (deltaFromAnchor <= -8) {
      directionAnchorYRef.current = latest;
      setIsAutoHidden(false);
    } else if (
      (latest > prevY && deltaFromAnchor < 0) ||
      (latest < prevY && deltaFromAnchor > 0)
    ) {
      directionAnchorYRef.current = latest;
    }
  });

  const deferredQuery = useDeferredValue(query);
  const normalizedQuery = normalize(deferredQuery);

  const webItems = useMemo(() => {
    if (!normalizedQuery) return featuredSystems;
    return featuredSystems.filter((sys) => {
      const hay = normalize(
        `${sys.title} ${sys.eyebrow} ${sys.summary} ${sys.tags.join(" ")}`
      );
      return hay.includes(normalizedQuery);
    });
  }, [featuredSystems, normalizedQuery]);

  const desktopItems = useMemo(() => {
    if (!normalizedQuery) return ecosystemApps;
    return ecosystemApps.filter((app) => {
      const hay = normalize(
        `${app.name} ${app.platform} ${app.summary} ${app.indexLabel}`
      );
      return hay.includes(normalizedQuery);
    });
  }, [ecosystemApps, normalizedQuery]);

  const catalogItems = useMemo(() => {
    if (!normalizedQuery) return publishedCatalog;
    return publishedCatalog.filter((entry) => {
      const hay = normalize(
        `${entry.name} ${entry.category} ${entry.stack} ${entry.year}`
      );
      return hay.includes(normalizedQuery);
    });
  }, [publishedCatalog, normalizedQuery]);

  const showWeb = (filter === "all" || filter === "web") && webItems.length > 0;
  const showDesktop =
    (filter === "all" || filter === "desktop") && desktopItems.length > 0;
  const showCatalog =
    (filter === "all" || filter === "catalog") && catalogItems.length > 0;

  const visibleCount =
    (filter === "all" || filter === "web" ? webItems.length : 0) +
    (filter === "all" || filter === "desktop" ? desktopItems.length : 0) +
    (filter === "all" || filter === "catalog" ? catalogItems.length : 0);

  const hasMatches = showWeb || showDesktop || showCatalog;

  const resetFilters = () => {
    setFilter("all");
    setQuery("");
  };

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  const sectionMotion = prefersReducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 18 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -12 },
        transition: { duration: 0.32, ease: [0.22, 1, 0.36, 1] as const },
      };

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-[#141414] text-[#ece6d8]">
      {/* Subtle ambient depth glow matching main portfolio */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[520px] bg-[radial-gradient(ellipse_70%_55%_at_50%_-10%,rgba(255,77,31,0.14),transparent_72%)]"
      />

      {/* Synced warm-cream floating pill navbar with progress rail & smart auto-hide */}
      <header
        onPointerEnter={() => {
          isInteractingRef.current = true;
          setIsAutoHidden(false);
        }}
        onPointerLeave={() => {
          isInteractingRef.current = false;
        }}
        onFocusCapture={() => {
          isInteractingRef.current = true;
          setIsAutoHidden(false);
        }}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            isInteractingRef.current = false;
          }
        }}
        style={{
          top: "calc(10px + env(safe-area-inset-top, 0px))",
        }}
        className={`fixed inset-x-0 z-50 mx-auto w-[min(1180px,calc(100%-20px-env(safe-area-inset-left,0px)-env(safe-area-inset-right,0px)))] transition-[transform,opacity] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isAutoHidden
            ? "pointer-events-none -translate-y-[calc(100%+24px)] opacity-0"
            : "translate-y-0 opacity-100"
        }`}
      >
        <nav
          aria-label="Projects navigation"
          className="relative flex min-h-[60px] items-center justify-between gap-3 overflow-hidden rounded-full bg-[#ece6d8]/95 py-1.5 pr-1.5 pl-4 text-[#141414] shadow-[0_14px_40px_rgba(0,0,0,0.38)] backdrop-blur-md sm:min-h-[64px] sm:py-2 sm:pr-2 sm:pl-5"
        >
          {/* Layer 1: translucent sand progress wash */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 origin-left bg-[#ff4d1f]/[0.07]"
            style={{ scaleX: activeProgress }}
          />
          {/* Layer 2: crisp bottom vermilion progress rail */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left bg-[#ff4d1f]"
            style={{ scaleX: activeProgress }}
          />

          <div className="relative z-10 flex min-w-0 items-center gap-2.5 sm:gap-3">
            <NewTabLink
              href="/"
              className="inline-flex min-h-[44px] min-w-0 items-center gap-2.5 text-[#141414] transition-opacity touch-manipulation hover:opacity-80"
              aria-label={`${SITE_META.name} — Back to portfolio (opens in a new tab)`}
              suppressSrHint
            >
              <img
                src={SITE_META.logo}
                alt=""
                width={32}
                height={32}
                className="h-8 w-8 shrink-0 rounded-full object-cover"
              />
              <span className="truncate font-display text-sm font-extrabold uppercase tracking-[-0.01em] sm:text-base">
                {SITE_META.name}
              </span>
            </NewTabLink>
            <span
              className="hidden text-[#141414]/30 sm:inline"
              aria-hidden="true"
            >
              /
            </span>
            <span className="hidden rounded-full bg-[#141414]/10 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold tracking-[0.04em] text-[#141414]/80 sm:inline-flex">
              ALL PROJECTS
            </span>
          </div>

          <NewTabLink
            href="/"
            className="group/back relative z-10 inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full bg-[#141414] py-1.5 pr-1.5 pl-4 text-xs font-semibold text-[#ece6d8] transition-colors touch-manipulation hover:bg-[#1f1f1f]"
          >
            <span className="hidden sm:inline">Back to portfolio</span>
            <span className="sm:hidden">Portfolio</span>
            <span
              className="grid h-8 w-8 place-items-center rounded-full bg-[#ff4d1f] text-[#141414] transition-transform duration-200 group-hover/back:-translate-x-0.5"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3.5 w-3.5"
              >
                <path d="M12.5 8H3.5M7 4.5 3.5 8 7 11.5" />
              </svg>
            </span>
          </NewTabLink>
        </nav>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 pt-28 pb-16 sm:px-8 sm:pt-32 sm:pb-20">
        <div className="flex flex-col gap-6 border-b border-[#2c2a27] pb-10">
          <p className="font-mono text-xs uppercase tracking-[0.08em] text-[#ff4d1f]">
            Complete Local Archive · {TOTAL_SYSTEMS} Shipped Systems
          </p>
          <h1 className="font-display text-4xl font-extrabold uppercase tracking-[-0.02em] text-[#ece6d8] sm:text-6xl">
            All Projects &amp; Platforms
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-[#a7a194]">
            Every web platform, peer-to-peer transfer system, cloud service, and
            native Rust &amp; Tauri Windows utility — built with equal craft and
            attention to detail.
          </p>

          {/* Filter pills + live search bar */}
          <div className="flex flex-col gap-4 pt-2 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="tablist"
              aria-label="Filter projects"
              className="flex flex-wrap gap-2"
            >
              {FILTERS.map((item) => {
                const active = filter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(item.id)}
                    className="relative min-h-[42px] cursor-pointer rounded-full border border-[#2c2a27] px-4 py-1.5 text-xs font-medium transition-colors touch-manipulation hover:border-[#ff4d1f]/50"
                  >
                    {active ? (
                      <motion.span
                        layoutId="projects-filter-pill"
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { type: "spring", stiffness: 360, damping: 28 }
                        }
                        className="absolute inset-0 rounded-full bg-[#ff4d1f]"
                      />
                    ) : null}
                    <span
                      className={
                        active
                          ? "relative z-10 font-semibold text-[#141414]"
                          : "relative z-10 text-[#a7a194] hover:text-[#ece6d8]"
                      }
                    >
                      {item.label} ({item.count})
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-[290px]">
              <label htmlFor="projects-search" className="sr-only">
                Search projects by name, stack, or focus
              </label>
              <div className="flex min-h-[44px] items-center gap-2 rounded-full border border-[#2c2a27] bg-[#1b1b1b]/90 px-3.5 transition-colors focus-within:border-[#ff4d1f]/70">
                <SearchIcon />
                <input
                  id="projects-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setQuery("");
                  }}
                  placeholder="Search name, stack, or focus..."
                  className="w-full min-w-0 bg-transparent py-2 text-base text-[#ece6d8] placeholder:text-[#7c776e] focus:outline-none sm:py-1.5 sm:text-xs"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Clear search"
                    className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full text-[#a7a194] transition-colors touch-manipulation hover:bg-[#2c2a27] hover:text-[#ece6d8] sm:h-6 sm:w-6"
                  >
                    <svg
                      viewBox="0 0 14 14"
                      className="h-3 w-3 stroke-current stroke-2"
                      fill="none"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <path d="M3 3l8 8M11 3 3 11" />
                    </svg>
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          {normalizedQuery ? (
            <p className="font-mono text-xs text-[#a7a194]" role="status">
              Showing{" "}
              <span className="font-semibold text-[#ece6d8]">{visibleCount}</span>{" "}
              matching {visibleCount === 1 ? "system" : "systems"} for &ldquo;
              {query.trim()}&rdquo;
            </p>
          ) : null}
        </div>

        <AnimatePresence mode="popLayout">
          {!hasMatches ? (
            <motion.section
              key="empty-state"
              {...sectionMotion}
              className="mt-12 rounded-2xl border border-[#2c2a27] bg-[#161513] px-6 py-14 text-center"
            >
              <p className="font-display text-xl font-bold uppercase text-[#ece6d8]">
                No matching systems
              </p>
              <p className="mt-2 text-sm text-[#a7a194]">
                Nothing matched &ldquo;{query.trim()}&rdquo; in this category.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-6 inline-flex min-h-[42px] cursor-pointer items-center justify-center rounded-full bg-[#ff4d1f] px-5 py-2 text-xs font-semibold text-[#141414] transition-opacity hover:opacity-90"
              >
                Reset filters
              </button>
            </motion.section>
          ) : null}

          {showWeb ? (
            <motion.section
              key="section-web"
              {...sectionMotion}
              className="pt-12"
              aria-labelledby="archive-web"
            >
              <div className="mb-6 flex items-baseline justify-between gap-4">
                <h2
                  id="archive-web"
                  className="font-display text-2xl font-bold uppercase tracking-[-0.01em] text-[#ece6d8]"
                >
                  Web Platforms
                </h2>
                <span className="font-mono text-xs text-[#a7a194]">
                  {webItems.length} {webItems.length === 1 ? "PLATFORM" : "PLATFORMS"}
                </span>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                {webItems.map((sys) => (
                  <SpotlightCard
                    key={sys.id}
                    variant="dark"
                    className="group/card flex flex-col justify-between p-4 transition-colors duration-200 hover:border-[#ff4d1f]/40"
                  >
                    <div className="flex flex-col gap-3">
                      <div className="aspect-[4/3] overflow-hidden rounded-xl border border-[#2c2a27] bg-[#141414]">
                        <SmartMedia
                          src={sys.image}
                          alt={sys.imageAlt}
                          width={1200}
                          height={900}
                          className="object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] [@media(hover:hover)]:group-hover/card:scale-[1.025]"
                          loading="lazy"
                          spinnerSize="md"
                          tone="dark"
                        />
                      </div>
                      <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#ff4d1f]">
                        {sys.eyebrow}
                      </p>
                      <h3 className="font-display text-xl font-bold uppercase text-[#ece6d8]">
                        <NewTabLink
                          href={sys.liveUrl}
                          className="group/link inline-flex items-center gap-1.5 transition-colors hover:text-[#ff4d1f]"
                        >
                          <span>{sys.title}</span>
                          <ArrowIcon className="h-4 w-4 -translate-x-1 translate-y-1 opacity-0 transition-all duration-200 [@media(hover:none)]:translate-x-0 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100 [@media(hover:hover)]:group-hover/link:translate-x-0 [@media(hover:hover)]:group-hover/link:translate-y-0 [@media(hover:hover)]:group-hover/link:opacity-100" />
                        </NewTabLink>
                      </h3>
                      <p className="text-sm leading-relaxed text-[#a7a194]">
                        {sys.summary}
                      </p>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#2c2a27] pt-3 text-xs">
                      <div className="flex flex-wrap gap-1.5">
                        {sys.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full border border-[#2c2a27] bg-[#141414] px-2.5 py-0.5 font-mono text-[11px] text-[#a7a194]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center gap-4">
                        <NewTabLink
                          href={sys.liveUrl}
                          className="group/link inline-flex min-h-[44px] items-center gap-1 px-1.5 font-medium text-[#ece6d8] transition-colors touch-manipulation [@media(hover:hover)]:hover:text-[#ff4d1f]"
                        >
                          <span>Live</span>
                          <ArrowIcon className="h-3.5 w-3.5 -translate-x-0.5 translate-y-0.5 opacity-0 transition-all duration-200 [@media(hover:none)]:translate-x-0 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100 [@media(hover:hover)]:group-hover/link:translate-x-0 [@media(hover:hover)]:group-hover/link:translate-y-0 [@media(hover:hover)]:group-hover/link:opacity-100" />
                        </NewTabLink>
                        {sys.githubUrl ? (
                          <NewTabLink
                            href={sys.githubUrl}
                            className="group/link inline-flex min-h-[44px] items-center gap-1 px-1.5 font-medium text-[#a7a194] transition-colors touch-manipulation [@media(hover:hover)]:hover:text-[#ece6d8]"
                          >
                            <span>Source</span>
                            <ArrowIcon className="h-3.5 w-3.5 -translate-x-0.5 translate-y-0.5 opacity-0 transition-all duration-200 [@media(hover:none)]:translate-x-0 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100 [@media(hover:hover)]:group-hover/link:translate-x-0 [@media(hover:hover)]:group-hover/link:translate-y-0 [@media(hover:hover)]:group-hover/link:opacity-100" />
                          </NewTabLink>
                        ) : null}
                      </div>
                    </div>
                  </SpotlightCard>
                ))}
              </div>
            </motion.section>
          ) : null}

          {showDesktop ? (
            <motion.section
              key="section-desktop"
              {...sectionMotion}
              className="pt-14"
              aria-labelledby="archive-desktop"
            >
              <div className="mb-6 flex items-baseline justify-between gap-4">
                <h2
                  id="archive-desktop"
                  className="font-display text-2xl font-bold uppercase tracking-[-0.01em] text-[#ece6d8]"
                >
                  Desktop &amp; Edge Suite
                </h2>
                <span className="font-mono text-xs text-[#a7a194]">
                  {desktopItems.length}{" "}
                  {desktopItems.length === 1 ? "UTILITY" : "UTILITIES"}
                </span>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {desktopItems.map((app) => (
                  <SpotlightCard
                    key={app.id}
                    variant="dark"
                    className="group/card flex flex-col justify-between p-3.5 transition-colors duration-200 hover:border-[#ff4d1f]/40"
                  >
                    <div className="flex flex-col gap-2.5">
                      <div className="aspect-[5/4] overflow-hidden rounded-xl border border-[#2c2a27] bg-[#141414]">
                        <SmartMedia
                          src={app.image}
                          alt={app.imageAlt}
                          width={1000}
                          height={800}
                          className="object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] [@media(hover:hover)]:group-hover/card:scale-[1.03]"
                          loading="lazy"
                          spinnerSize="md"
                          tone="dark"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10.5px] uppercase tracking-[0.05em] text-[#ff4d1f]">
                          {app.platform}
                        </span>
                        <span className="font-mono text-[10.5px] text-[#5c5a55]">
                          {app.indexLabel}
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-bold uppercase text-[#ece6d8]">
                        <NewTabLink
                          href={app.docsUrl}
                          className="group/link inline-flex items-center gap-1.5 transition-colors hover:text-[#ff4d1f]"
                        >
                          <span>{app.name}</span>
                          <ArrowIcon className="h-3.5 w-3.5 -translate-x-0.5 translate-y-0.5 opacity-0 transition-all duration-200 [@media(hover:none)]:translate-x-0 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100 [@media(hover:hover)]:group-hover/link:translate-x-0 [@media(hover:hover)]:group-hover/link:translate-y-0 [@media(hover:hover)]:group-hover/link:opacity-100" />
                        </NewTabLink>
                      </h3>
                      <p className="text-xs leading-relaxed text-[#a7a194]">
                        {app.summary}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center gap-4 border-t border-[#2c2a27] pt-2.5 text-xs">
                      <NewTabLink
                        href={app.downloadUrl}
                        className="group/link inline-flex min-h-[44px] items-center gap-1 px-1 font-medium text-[#ece6d8] transition-colors touch-manipulation [@media(hover:hover)]:hover:text-[#ff4d1f]"
                      >
                        <span>Download</span>
                        <ArrowIcon className="h-3.5 w-3.5 -translate-x-0.5 translate-y-0.5 opacity-0 transition-all duration-200 [@media(hover:none)]:translate-x-0 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100 [@media(hover:hover)]:group-hover/link:translate-x-0 [@media(hover:hover)]:group-hover/link:translate-y-0 [@media(hover:hover)]:group-hover/link:opacity-100" />
                      </NewTabLink>
                      <NewTabLink
                        href={app.docsUrl}
                        className="group/link inline-flex min-h-[44px] items-center gap-1 px-1 font-medium text-[#a7a194] transition-colors touch-manipulation [@media(hover:hover)]:hover:text-[#ece6d8]"
                      >
                        <span>Docs</span>
                        <ArrowIcon className="h-3.5 w-3.5 -translate-x-0.5 translate-y-0.5 opacity-0 transition-all duration-200 [@media(hover:none)]:translate-x-0 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100 [@media(hover:hover)]:group-hover/link:translate-x-0 [@media(hover:hover)]:group-hover/link:translate-y-0 [@media(hover:hover)]:group-hover/link:opacity-100" />
                      </NewTabLink>
                    </div>
                  </SpotlightCard>
                ))}
              </div>
            </motion.section>
          ) : null}

          {showCatalog ? (
            <motion.section
              key="section-catalog"
              {...sectionMotion}
              className="pt-14"
              aria-labelledby="archive-catalog"
            >
              <div className="mb-6 flex items-baseline justify-between gap-4">
                <h2
                  id="archive-catalog"
                  className="font-display text-2xl font-bold uppercase tracking-[-0.01em] text-[#ece6d8]"
                >
                  Systems Catalog
                </h2>
                <span className="font-mono text-xs text-[#a7a194]">
                  {catalogItems.length}{" "}
                  {catalogItems.length === 1 ? "PLATFORM" : "PLATFORMS"}
                </span>
              </div>
              <div className="overflow-hidden rounded-2xl border border-[#2c2a27] bg-[#161513]">
                <table className="block w-full border-collapse text-left text-sm md:table">
                  <thead className="sr-only border-b border-[#2c2a27] font-mono text-[11px] uppercase tracking-[0.06em] text-[#a7a194] md:not-sr-only md:table-header-group">
                    <tr>
                      <th scope="col" className="px-5 py-3.5">
                        Platform
                      </th>
                      <th scope="col" className="px-5 py-3.5">
                        Focus
                      </th>
                      <th scope="col" className="px-5 py-3.5">
                        Stack
                      </th>
                      <th scope="col" className="px-5 py-3.5 text-right">
                        Link
                      </th>
                    </tr>
                  </thead>
                  <tbody className="block md:table-row-group">
                    {catalogItems.map((entry) => (
                      <tr
                        key={entry.id}
                        className="group/row grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1.5 border-b border-[#2c2a27]/70 px-4 py-4 transition-colors last:border-b-0 hover:bg-[#1e1d1a] md:table-row md:p-0"
                      >
                        <th
                          scope="row"
                          className="col-start-1 row-start-1 block min-w-0 font-display text-base font-bold uppercase text-[#ece6d8] md:table-cell md:px-5 md:py-4"
                        >
                          <NewTabLink
                            href={entry.liveUrl}
                            className="inline-flex max-w-full flex-wrap items-center gap-1.5 transition-colors group-hover/row:text-[#ff4d1f]"
                          >
                            <span>{entry.name}</span>
                            <ArrowIcon className="h-3.5 w-3.5 -translate-x-1 translate-y-1 text-[#ff4d1f] opacity-0 transition-all duration-200 [@media(hover:none)]:translate-x-0 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100 [@media(hover:hover)]:group-hover/row:translate-x-0 [@media(hover:hover)]:group-hover/row:translate-y-0 [@media(hover:hover)]:group-hover/row:opacity-100" />
                          </NewTabLink>
                        </th>
                        <td className="col-start-1 row-start-2 block min-w-0 text-xs text-[#a7a194] md:table-cell md:px-5 md:py-4 md:text-sm">
                          {entry.category}
                        </td>
                        <td className="col-start-2 row-start-1 block self-center text-right font-mono text-[11px] text-[#ece6d8] md:table-cell md:px-5 md:py-4 md:text-left md:text-xs">
                          {entry.stack}
                        </td>
                        <td className="col-start-2 row-start-2 block self-center text-right text-xs md:table-cell md:px-5 md:py-4 md:text-sm">
                          <NewTabLink
                            href={entry.liveUrl}
                            className="inline-flex items-center gap-1 font-medium text-[#ece6d8] transition-colors group-hover/row:text-[#ff4d1f]"
                          >
                            <span>Visit {entry.year}</span>
                            <ArrowIcon className="h-3.5 w-3.5 -translate-x-1 translate-y-1 text-[#ff4d1f] opacity-0 transition-all duration-200 [@media(hover:none)]:translate-x-0 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100 [@media(hover:hover)]:group-hover/row:translate-x-0 [@media(hover:hover)]:group-hover/row:translate-y-0 [@media(hover:hover)]:group-hover/row:opacity-100" />
                          </NewTabLink>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.section>
          ) : null}
        </AnimatePresence>
      </main>

      <footer className="relative z-10 border-t border-[#2c2a27] bg-[#141414]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 sm:flex-row sm:items-center sm:px-8">
          <div className="flex items-center gap-3">
            <img
              src={SITE_META.logo}
              alt=""
              width={28}
              height={28}
              className="h-7 w-7 rounded-full object-cover"
            />
            <p className="font-mono text-xs text-[#a7a194]">
              {SITE_META.copyright}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <NewTabLink
              href="/"
              className="inline-flex min-h-[40px] items-center rounded-full border border-[#2c2a27] px-4 py-1.5 text-xs font-medium text-[#ece6d8] transition-colors hover:border-[#ff4d1f]/60 hover:text-[#ff4d1f]"
            >
              Portfolio home
            </NewTabLink>
            <button
              type="button"
              onClick={scrollToTop}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full bg-[#1b1b1b] px-4 py-1.5 text-xs font-medium text-[#ece6d8] transition-colors hover:text-[#ff4d1f]"
            >
              <span>Back to top</span>
              <span aria-hidden="true">↑</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
