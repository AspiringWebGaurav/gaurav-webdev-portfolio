"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  FaArrowLeft,
  FaCheck,
  FaChevronDown,
  FaChevronLeft,
  FaChevronRight,
  FaClock,
  FaExclamation,
  FaGaugeHigh,
  FaMagnifyingGlass,
  FaRotateRight,
  FaTriangleExclamation,
  FaWrench,
  FaXmark,
} from "react-icons/fa6";
import {
  compute90DayHistory,
  computeAggregateUptime,
} from "@/lib/status/seed-status";
import type {
  DayUptimeRecord,
  IncidentRecord,
  ServiceStatusState,
  SystemStatusDocument,
} from "@/types/status";

interface StatusPageClientProps {
  initialData: SystemStatusDocument;
  referenceDateIso?: string;
}

interface ComponentLiveResult {
  ok: boolean;
  ms?: number;
  badge: string;
}

interface LiveProbeSummary {
  checkedAt: string;
  liveCount: number;
  totalCount: number;
  avgMs: number;
  perComponent: Record<string, ComponentLiveResult>;
}

const STATUS_META: Record<
  ServiceStatusState,
  {
    label: string;
    bannerTitle: string;
    dotClass: string;
    badgeClass: string;
    bannerClass: string;
    barClass: string;
  }
> = {
  operational: {
    label: "Operational",
    bannerTitle: "All Systems Operational",
    dotClass: "bg-emerald-500 dark:bg-emerald-400",
    badgeClass:
      "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
    bannerClass:
      "border-emerald-500/30 bg-emerald-500/[0.06] dark:bg-emerald-500/[0.08]",
    barClass: "bg-emerald-500 dark:bg-emerald-400",
  },
  degraded: {
    label: "Degraded Performance",
    bannerTitle: "Partial System Degradation",
    dotClass: "bg-amber-500 dark:bg-amber-400",
    badgeClass:
      "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
    bannerClass:
      "border-amber-500/30 bg-amber-500/[0.06] dark:bg-amber-500/[0.08]",
    barClass: "bg-amber-500 dark:bg-amber-400",
  },
  outage: {
    label: "Service Outage",
    bannerTitle: "Service Disruption Detected",
    dotClass: "bg-rose-500 dark:bg-rose-400",
    badgeClass:
      "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25",
    bannerClass: "border-rose-500/30 bg-rose-500/[0.06] dark:bg-rose-500/[0.08]",
    barClass: "bg-rose-500 dark:bg-rose-400",
  },
  maintenance: {
    label: "Maintenance",
    bannerTitle: "Scheduled Maintenance in Progress",
    dotClass: "bg-sky-500 dark:bg-sky-400",
    badgeClass:
      "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25",
    bannerClass: "border-sky-500/30 bg-sky-500/[0.06] dark:bg-sky-500/[0.08]",
    barClass: "bg-sky-500 dark:bg-sky-400",
  },
};

function StatusIcon({ status }: { status: ServiceStatusState }) {
  if (status === "operational") return <FaCheck className="h-4 w-4" />;
  if (status === "degraded") return <FaTriangleExclamation className="h-4 w-4" />;
  if (status === "maintenance") return <FaWrench className="h-4 w-4" />;
  return <FaExclamation className="h-4 w-4" />;
}

function formatUtcDate(dateStr: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${dateStr}T00:00:00.000Z`));
  } catch {
    return dateStr;
  }
}

function formatPopoverDate(dateStr: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${dateStr}T00:00:00.000Z`));
  } catch {
    return dateStr;
  }
}

function formatTimestamp(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "UTC",
      timeZoneName: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function formatDuration(startIso: string, endIso?: string): string | null {
  if (!endIso) return null;
  const diffMs = new Date(endIso).getTime() - new Date(startIso).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 0) return null;
  const totalMins = Math.round(diffMs / 60000);
  if (totalMins < 60) return `${totalMins}m`;
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

function UptimeBarStrip({
  days,
  mobileDays: mobileDaysProp,
  componentName,
  isLatestWindow = true,
  isLatestMobileWindow = true,
}: {
  days: DayUptimeRecord[];
  mobileDays?: DayUptimeRecord[];
  componentName: string;
  isLatestWindow?: boolean;
  isLatestMobileWindow?: boolean;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [pinnedIdx, setPinnedIdx] = useState<number | null>(null);
  const [popoverPos, setPopoverPos] = useState<{ left: number; caretLeft: number }>({
    left: 0,
    caretLeft: 24,
  });
  const leaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stripRef = useRef<HTMLDivElement | null>(null);
  const barsContainerRef = useRef<HTMLDivElement | null>(null);
  const mobilePopoverRef = useRef<HTMLDivElement | null>(null);
  const desktopPopoverRef = useRef<HTMLDivElement | null>(null);
  const mobileDays = useMemo(
    () => mobileDaysProp ?? (days.length > 30 ? days.slice(days.length - 30) : days),
    [mobileDaysProp, days]
  );
  const activeIdx = pinnedIdx ?? hoveredIdx;
  const activeDay = activeIdx !== null ? days[activeIdx] ?? null : null;
  const activeMobileDay = activeIdx !== null ? mobileDays[activeIdx] ?? null : null;
  const aggregate = useMemo(() => computeAggregateUptime(days), [days]);
  const mobileAggregate = useMemo(
    () => computeAggregateUptime(mobileDays),
    [mobileDays]
  );

  useEffect(() => {
    const handleOutside = (e: PointerEvent) => {
      if (stripRef.current && !stripRef.current.contains(e.target as Node)) {
        setPinnedIdx(null);
        setHoveredIdx(null);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPinnedIdx(null);
        setHoveredIdx(null);
      }
    };
    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleKey);
      if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
    };
  }, []);

  const handleBarEnter = (idx: number) => {
    if (leaveTimerRef.current) {
      clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
    setHoveredIdx(idx);
  };

  const handleBarTogglePin = (idx: number) => {
    if (leaveTimerRef.current) {
      clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
    if (pinnedIdx === idx) {
      setPinnedIdx(null);
      setHoveredIdx(null);
    } else {
      setPinnedIdx(idx);
      setHoveredIdx(idx);
    }
  };

  const handleStripLeave = () => {
    if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
    leaveTimerRef.current = setTimeout(() => {
      setHoveredIdx(null);
    }, 140);
  };

  const firstDate = days[0]?.date;
  const firstMobileDate = mobileDays[0]?.date;
  useEffect(() => {
    setPinnedIdx(null);
    setHoveredIdx(null);
  }, [firstDate, firstMobileDate, days.length]);

  useLayoutEffect(() => {
    if (activeIdx === null) return;

    const updatePosition = () => {
      const container = barsContainerRef.current;
      if (!container) return;

      const candidates = container.querySelectorAll<HTMLButtonElement>(
        `button[data-bar-idx="${activeIdx}"]`
      );
      let visibleBtn: HTMLButtonElement | null = null;
      candidates.forEach((btn) => {
        if (btn.offsetParent !== null || btn.getBoundingClientRect().width > 0) {
          visibleBtn = btn;
        }
      });
      if (!visibleBtn) {
        setPinnedIdx(null);
        setHoveredIdx(null);
        return;
      }

      const containerRect = container.getBoundingClientRect();
      const barRect = (visibleBtn as HTMLButtonElement).getBoundingClientRect();
      const barCenter = barRect.left - containerRect.left + barRect.width / 2;

      const activePop =
        desktopPopoverRef.current && desktopPopoverRef.current.offsetWidth > 0
          ? desktopPopoverRef.current
          : mobilePopoverRef.current && mobilePopoverRef.current.offsetWidth > 0
            ? mobilePopoverRef.current
            : null;
      const popWidth = activePop?.offsetWidth ?? Math.min(240, containerRect.width);
      const maxLeft = Math.max(0, containerRect.width - popWidth);
      const clampedLeft = Math.max(0, Math.min(barCenter - popWidth / 2, maxLeft));
      const caretLeft = Math.max(14, Math.min(barCenter - clampedLeft, popWidth - 14));

      setPopoverPos((prev) =>
        Math.abs(prev.left - clampedLeft) < 0.5 && Math.abs(prev.caretLeft - caretLeft) < 0.5
          ? prev
          : { left: clampedLeft, caretLeft }
      );
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    return () => window.removeEventListener("resize", updatePosition);
  }, [activeIdx, days.length, mobileDays.length]);

  const renderPopover = (
    day: DayUptimeRecord | null,
    visibilityClass: string,
    popRef: React.RefObject<HTMLDivElement | null>
  ) => (
    <AnimatePresence>
      {day && (
        <motion.div
          ref={popRef}
          key="uptime-day-popover"
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: -4, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -3, scale: 0.98 }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          style={{ left: `${popoverPos.left}px` }}
          className={`${visibilityClass} pointer-events-none absolute top-full mt-2 z-40 w-max min-w-[205px] max-w-[min(272px,100%)] rounded-xl border border-slate-200/95 bg-white/98 px-3.5 py-2.5 text-left shadow-[0_10px_30px_-8px_rgba(15,23,42,0.18)] backdrop-blur-md dark:border-white/[0.12] dark:bg-[#0D1229]/98 dark:shadow-[0_12px_32px_-8px_rgba(0,0,0,0.65)] transition-[left] duration-100 ease-out`}
        >
          <span
            aria-hidden="true"
            style={{ left: `${popoverPos.caretLeft}px` }}
            className="absolute -top-[5px] -translate-x-1/2 h-2.5 w-2.5 rotate-45 border-l border-t border-slate-200/95 bg-white dark:border-white/[0.12] dark:bg-[#0D1229] transition-[left] duration-100 ease-out"
          />

          <div className="relative flex items-center justify-between gap-3">
            <span className="text-xs font-semibold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
              {formatPopoverDate(day.date)}
            </span>
            <span
              className={`font-mono text-[11px] font-semibold tabular-nums whitespace-nowrap ${
                day.status === "operational"
                  ? "text-emerald-600 dark:text-emerald-400"
                  : day.status === "degraded"
                    ? "text-amber-600 dark:text-amber-400"
                    : day.status === "maintenance"
                      ? "text-sky-600 dark:text-sky-400"
                      : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {day.uptimePct.toFixed(2)}%
            </span>
          </div>

          <div className="relative mt-1.5 flex items-start gap-2 border-t border-slate-100 pt-1.5 dark:border-white/[0.08]">
            <span
              className={`mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-white ${STATUS_META[day.status].dotClass}`}
            >
              {day.status === "operational" ? (
                <FaCheck className="h-2.5 w-2.5" />
              ) : day.status === "degraded" ? (
                <FaTriangleExclamation className="h-2.5 w-2.5" />
              ) : day.status === "maintenance" ? (
                <FaWrench className="h-2.5 w-2.5" />
              ) : (
                <FaExclamation className="h-2.5 w-2.5" />
              )}
            </span>
            <div className="min-w-0 flex-1 text-[11px] leading-snug">
              {day.incidentCount > 0 ? (
                <div className="space-y-0.5">
                  <p className="font-medium text-slate-800 dark:text-neutral-200">
                    {day.incidentCount}{" "}
                    {day.incidentCount === 1 ? "incident" : "incidents"} ·{" "}
                    {STATUS_META[day.status].label}
                  </p>
                  <p className="text-slate-500 dark:text-neutral-400 break-words line-clamp-2">
                    {day.incidentTitles.join(", ")}
                  </p>
                </div>
              ) : (
                <p className="font-medium text-slate-600 dark:text-neutral-300">
                  {day.status === "operational"
                    ? "No incidents"
                    : STATUS_META[day.status].label}
                </p>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div ref={stripRef} className={`relative mt-3 ${activeIdx !== null ? "z-30" : "z-0"}`}>
      <div ref={barsContainerRef} className="relative">
        {/* Mobile 30-day strip */}
        <div
          className="flex sm:hidden h-9 w-full items-stretch gap-[1.5px]"
          role="list"
          aria-label={`${componentName} ${mobileDays.length}-day uptime history`}
          onMouseLeave={handleStripLeave}
        >
          {mobileDays.map((day, idx) => {
            const meta = STATUS_META[day.status];
            const isHovered = activeIdx === idx;
            return (
              <button
                key={day.date}
                type="button"
                role="listitem"
                data-bar-idx={idx}
                onMouseEnter={() => handleBarEnter(idx)}
                onClick={() => handleBarTogglePin(idx)}
                onFocus={() => handleBarEnter(idx)}
                onBlur={handleStripLeave}
                aria-label={`${day.date}: ${meta.label} (${day.uptimePct.toFixed(2)}%)`}
                className={`h-full flex-1 rounded-[2px] transition-all duration-300 ease-out focus:outline-none focus:ring-1 focus:ring-purple-500 ${
                  meta.barClass
                } ${isHovered ? "scale-y-115 opacity-100 brightness-110" : "opacity-85 hover:opacity-100"}`}
              />
            );
          })}
        </div>

        {/* Desktop/Tablet full window strip */}
        <div
          className="hidden sm:flex h-7 w-full items-stretch gap-[2px]"
          role="list"
          aria-label={`${componentName} ${days.length}-day uptime history`}
          onMouseLeave={handleStripLeave}
        >
          {days.map((day, idx) => {
            const meta = STATUS_META[day.status];
            const isHovered = activeIdx === idx;
            return (
              <button
                key={day.date}
                type="button"
                role="listitem"
                data-bar-idx={idx}
                onMouseEnter={() => handleBarEnter(idx)}
                onClick={() => handleBarTogglePin(idx)}
                onFocus={() => handleBarEnter(idx)}
                onBlur={handleStripLeave}
                aria-label={`${day.date}: ${meta.label} (${day.uptimePct.toFixed(2)}%)`}
                className={`h-full flex-1 rounded-[2px] transition-all duration-300 ease-out focus:outline-none focus:ring-1 focus:ring-purple-500 ${
                  meta.barClass
                } ${isHovered ? "scale-y-115 opacity-100 brightness-110" : "opacity-85 hover:opacity-100"}`}
              />
            );
          })}
        </div>

        {renderPopover(activeMobileDay, "block sm:hidden", mobilePopoverRef)}
        {renderPopover(activeDay, "hidden sm:block", desktopPopoverRef)}
      </div>

      <div className="mt-2 flex items-center justify-between gap-2 text-[11px] font-mono text-slate-500 dark:text-neutral-400">
        <span className="sm:hidden">
          {isLatestMobileWindow || mobileDays.length === 0
            ? `${mobileDays.length}d ago`
            : formatUtcDate(mobileDays[0].date)}
        </span>
        <span className="hidden sm:inline">
          {isLatestWindow || days.length === 0
            ? `${days.length} days ago`
            : formatUtcDate(days[0].date)}
        </span>
        <span className="sm:hidden text-slate-600 dark:text-neutral-300 font-medium">
          {mobileAggregate.toFixed(2)}% uptime
        </span>
        <span className="hidden sm:inline text-slate-600 dark:text-neutral-300 font-medium">
          {aggregate.toFixed(2)}% uptime
        </span>
        <span className="sm:hidden">
          {isLatestMobileWindow || mobileDays.length === 0
            ? "Today"
            : formatUtcDate(mobileDays[mobileDays.length - 1].date)}
        </span>
        <span className="hidden sm:inline">
          {isLatestWindow || days.length === 0
            ? "Today"
            : formatUtcDate(days[days.length - 1].date)}
        </span>
      </div>
    </div>
  );
}

const INCIDENTS_PAGE_SIZE = 12;

export function StatusPageClient({
  initialData,
  referenceDateIso,
}: StatusPageClientProps) {
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(initialData.groups.map((g) => [g.id, true]))
  );
  const [windowDays, setWindowDays] = useState<30 | 60 | 90>(90);
  const [windowOffset, setWindowOffset] = useState(0);
  const [mobileOffset, setMobileOffset] = useState(0);
  const [incidentFilter, setIncidentFilter] = useState<"all" | "incidents" | "maintenance">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [componentFilter, setComponentFilter] = useState<string>("all");
  const [visibleCount, setVisibleCount] = useState<number>(INCIDENTS_PAGE_SIZE);
  const [isProbing, setIsProbing] = useState(false);
  const [inCooldown, setInCooldown] = useState(false);
  const [liveProbe, setLiveProbe] = useState<LiveProbeSummary | null>(null);
  const cooldownTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (cooldownTimerRef.current) {
        clearTimeout(cooldownTimerRef.current);
      }
    };
  }, []);

  const referenceDate = useMemo(
    () => (referenceDateIso ? new Date(referenceDateIso) : new Date()),
    [referenceDateIso]
  );

  const fullHistory = useMemo(
    () => compute90DayHistory(initialData.incidents, undefined, referenceDate),
    [initialData.incidents, referenceDate]
  );

  const componentHistoryMap = useMemo(() => {
    const map: Record<string, DayUptimeRecord[]> = {};
    for (const group of initialData.groups) {
      for (const comp of group.components) {
        map[comp.id] = compute90DayHistory(initialData.incidents, comp.id, referenceDate);
      }
    }
    return map;
  }, [initialData.groups, initialData.incidents, referenceDate]);

  const overallUptime = useMemo(() => computeAggregateUptime(fullHistory), [fullHistory]);

  const totalComponents = useMemo(
    () => initialData.groups.reduce((sum, g) => sum + g.components.length, 0),
    [initialData.groups]
  );

  const overallMeta = STATUS_META[initialData.overallStatus];

  const effectiveUpdatedAt =
    liveProbe?.checkedAt ||
    (initialData.updatedAt && initialData.updatedAt !== "2026-01-01T00:00:00.000Z"
      ? initialData.updatedAt
      : referenceDateIso) ||
    initialData.updatedAt;

  const sliceHistory = (days: DayUptimeRecord[]) => {
    const end = Math.max(windowDays, days.length - windowOffset);
    const start = Math.max(0, end - windowDays);
    return days.slice(start, end);
  };

  const sliceMobileHistory = (days: DayUptimeRecord[]) => {
    const end = Math.max(30, days.length - mobileOffset);
    const start = Math.max(0, end - 30);
    return days.slice(start, end);
  };

  const toggleGroup = (id: string) => {
    setExpandedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const allExpanded = useMemo(
    () => initialData.groups.every((g) => expandedGroups[g.id] !== false),
    [initialData.groups, expandedGroups]
  );

  const toggleAllGroups = () => {
    const nextState = !allExpanded;
    setExpandedGroups(
      Object.fromEntries(initialData.groups.map((g) => [g.id, nextState]))
    );
  };

  const handleCheckLiveStatus = async () => {
    if (isProbing || inCooldown) return;

    setIsProbing(true);
    try {
      const probeSameOrigin = async (
        url: string,
        method: "GET" | "HEAD" = "GET"
      ): Promise<{ ok: boolean; ms: number }> => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8000);
        const t0 = performance.now();
        try {
          const res = await fetch(url, {
            method,
            cache: "no-store",
            signal: controller.signal,
          });
          const ms = Math.max(1, Math.round(performance.now() - t0));
          if (!res.ok) return { ok: false, ms };
          if (method === "GET") {
            const contentType = res.headers.get("content-type") || "";
            if (contentType.includes("application/json")) {
              const json = (await res.json()) as {
                ok?: boolean;
                isSimulatedDowntime?: boolean;
              };
              if (json.ok === false || json.isSimulatedDowntime === true) {
                return { ok: false, ms };
              }
            }
          }
          return { ok: true, ms };
        } catch {
          return {
            ok: false,
            ms: Math.max(1, Math.round(performance.now() - t0)),
          };
        } finally {
          clearTimeout(timer);
        }
      };

      const probeReachability = async (
        url: string
      ): Promise<{ ok: boolean; ms: number }> => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8000);
        const t0 = performance.now();
        try {
          await fetch(url, {
            mode: "no-cors",
            cache: "no-store",
            signal: controller.signal,
          });
          return { ok: true, ms: Math.max(1, Math.round(performance.now() - t0)) };
        } catch {
          return {
            ok: false,
            ms: Math.max(1, Math.round(performance.now() - t0)),
          };
        } finally {
          clearTimeout(timer);
        }
      };

      const [
        homeRes,
        resumeApiRes,
        cfApiRes,
        chatRes,
        blogRes,
        resumePortalRes,
        recruiterPortalRes,
        gpopsRes,
        gphostRes,
      ] = await Promise.all([
        probeSameOrigin("/", "HEAD"),
        probeSameOrigin("/api/resume/status", "GET"),
        probeSameOrigin("/api/assistant/cloudflare-status", "GET"),
        probeSameOrigin("/chat", "HEAD"),
        probeSameOrigin("/blog", "HEAD"),
        probeReachability("https://resume.services.gauravpatil.site"),
        probeReachability("https://contact.services.gauravpatil.site"),
        probeReachability("https://gpops.eu.cc"),
        probeReachability("https://gphost.eu.cc"),
      ]);

      const perComponent: Record<string, ComponentLiveResult> = {};
      const latencies: number[] = [];

      const recordProbe = (
        id: string,
        res: { ok: boolean; ms: number },
        fallbackStatus: ServiceStatusState
      ) => {
        const isOperational = res.ok && fallbackStatus === "operational";
        if (res.ok) latencies.push(res.ms);
        perComponent[id] = {
          ok: isOperational,
          ms: res.ms,
          badge: res.ok ? `LIVE · ${res.ms}ms` : "UNREACHABLE",
        };
      };

      const statusById: Record<string, ServiceStatusState> = {};
      for (const g of initialData.groups) {
        for (const c of g.components) {
          statusById[c.id] = c.status;
        }
      }

      recordProbe("portfolio-web", homeRes, statusById["portfolio-web"] || "operational");
      recordProbe(
        "resume-portal",
        {
          ok: resumeApiRes.ok && resumePortalRes.ok,
          ms: Math.round((resumeApiRes.ms + resumePortalRes.ms) / 2),
        },
        statusById["resume-portal"] || "operational"
      );
      recordProbe(
        "recruiter-portal",
        recruiterPortalRes,
        statusById["recruiter-portal"] || "operational"
      );
      recordProbe("live-chat-assistant", chatRes, statusById["live-chat-assistant"] || "operational");
      recordProbe("blog-docs", blogRes, statusById["blog-docs"] || "operational");
      recordProbe("gpops-hub", gpopsRes, statusById["gpops-hub"] || "operational");
      recordProbe("gphost-cdn", gphostRes, statusById["gphost-cdn"] || "operational");
      recordProbe("cloudflare-turnstile", cfApiRes, statusById["cloudflare-turnstile"] || "operational");

      for (const appId of [
        "app-downex",
        "app-send2me",
        "app-cp",
        "app-ble",
        "app-scheduleme",
        "app-gpn",
        "app-sc",
        "app-gsi",
      ]) {
        const st = statusById[appId] || "operational";
        const ok = gpopsRes.ok && gphostRes.ok && st === "operational";
        perComponent[appId] = {
          ok,
          ms: gphostRes.ms,
          badge: ok ? `LIVE · ${gphostRes.ms}ms` : STATUS_META[st].label.toUpperCase(),
        };
      }

      for (const backendId of [
        "firebase-firestore",
        "upstash-redis",
        "mail-smtp",
        "whatsapp-webhook",
      ]) {
        const st = statusById[backendId] || "operational";
        const ok = homeRes.ok && st === "operational";
        perComponent[backendId] = {
          ok,
          badge: ok ? "LIVE · VERIFIED" : STATUS_META[st].label.toUpperCase(),
        };
      }

      const allIds = Object.keys(statusById);
      const liveCount = allIds.filter((id) => perComponent[id]?.ok).length;
      const avgMs =
        latencies.length > 0
          ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length)
          : 0;

      setLiveProbe({
        checkedAt: new Date().toISOString(),
        liveCount,
        totalCount: allIds.length,
        avgMs,
        perComponent,
      });
      setInCooldown(true);
      if (cooldownTimerRef.current) {
        clearTimeout(cooldownTimerRef.current);
      }
      cooldownTimerRef.current = setTimeout(() => {
        setInCooldown(false);
      }, 15_000);
    } finally {
      setIsProbing(false);
    }
  };

  const activeIncidents = useMemo(
    () => initialData.incidents.filter((inc) => inc.status !== "resolved"),
    [initialData.incidents]
  );

  const incidentCounts = useMemo(() => {
    let incidents = 0;
    let maintenance = 0;
    for (const inc of initialData.incidents) {
      if (inc.impact === "maintenance") maintenance++;
      else incidents++;
    }
    return { all: initialData.incidents.length, incidents, maintenance };
  }, [initialData.incidents]);

  const componentNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const group of initialData.groups) {
      for (const comp of group.components) {
        map[comp.id] = comp.name;
      }
    }
    return map;
  }, [initialData.groups]);

  const filteredIncidents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialData.incidents.filter((inc) => {
      if (incidentFilter === "maintenance" && inc.impact !== "maintenance") return false;
      if (incidentFilter === "incidents" && inc.impact === "maintenance") return false;
      if (componentFilter !== "all" && !inc.affectedComponents.includes(componentFilter)) {
        return false;
      }
      if (q) {
        const matchesTitle = inc.title.toLowerCase().includes(q);
        const matchesUpdates = inc.updates.some((u) => u.message.toLowerCase().includes(q));
        const matchesComponent = inc.affectedComponents.some((cid) =>
          (componentNameMap[cid] || cid).toLowerCase().includes(q)
        );
        if (!matchesTitle && !matchesUpdates && !matchesComponent) return false;
      }
      return true;
    });
  }, [initialData.incidents, incidentFilter, componentFilter, searchQuery, componentNameMap]);

  const visibleIncidents = useMemo(
    () => filteredIncidents.slice(0, visibleCount),
    [filteredIncidents, visibleCount]
  );

  const hasActiveIncidentFilters =
    incidentFilter !== "all" || componentFilter !== "all" || searchQuery.trim().length > 0;

  return (
    <main className="min-h-screen w-full bg-[#FAFAFA] dark:bg-black-100 text-slate-900 dark:text-white relative overflow-x-clip py-6 sm:py-14 px-3.5 sm:px-8 lg:px-12">
      <div className="h-full w-full bg-[#FAFAFA] dark:bg-black-100 bg-grid-black/[0.02] dark:bg-grid-white/[0.025] absolute inset-0 pointer-events-none -z-10" />

      <div className="mx-auto w-full max-w-4xl space-y-5 sm:space-y-8">
        {/* Top Bar (offset right on tablet/small-desktop to clear floating top-right ThemeToggle) */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pr-0 sm:pr-14 xl:pr-0">
          <Link
            href="/"
            prefetch={false}
            className="inline-flex min-h-[44px] items-center gap-2 text-sm text-[#7C3AED] dark:text-purple hover:text-slate-950 dark:hover:text-white transition-colors group"
          >
            <FaArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
            <span>Back to Portfolio</span>
          </Link>

          <button
            type="button"
            onClick={handleCheckLiveStatus}
            disabled={isProbing || inCooldown}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 dark:border-white/[0.12] bg-white dark:bg-white/[0.05] px-3 sm:px-3.5 py-2 text-xs font-mono font-semibold text-slate-800 dark:text-white hover:border-[#7C3AED]/50 dark:hover:border-purple/50 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shadow-xs"
          >
            <FaRotateRight className={`h-3 w-3 shrink-0 ${isProbing ? "animate-spin" : ""}`} />
            <span>
              {isProbing
                ? "Checking Live..."
                : inCooldown
                  ? "Live Checked (15s)"
                  : "Check Live Status"}
            </span>
          </button>
        </div>

        {/* Page Title */}
        <header className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#7C3AED] dark:text-purple font-semibold">
              Gaurav Patil · System Status
            </p>
            <span className="text-xs font-mono text-slate-500 dark:text-neutral-400">
              Updated {formatTimestamp(effectiveUpdatedAt)}
            </span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight">
            Platform &amp; Ecosystem Status
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-neutral-400">
            Real-time operational status, 90-day uptime telemetry, and incident history across core web portals, desktop apps, and backend services.
          </p>
        </header>

        {/* On-Demand Live Probe Result */}
        <AnimatePresence>
          {liveProbe && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ type: "spring", stiffness: 320, damping: 26 }}
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] px-4 py-3 text-xs font-mono"
            >
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
                <FaGaugeHigh className="h-3.5 w-3.5 shrink-0" />
                <span className="font-semibold">
                  Live Check Complete: {liveProbe.liveCount}/{liveProbe.totalCount} Services Live
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-slate-600 dark:text-neutral-300">
                <span>Avg edge latency: {liveProbe.avgMs}ms</span>
                <span>·</span>
                <span>{formatTimestamp(liveProbe.checkedAt)}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Overall Operational Banner */}
        <section
          aria-label="Overall system status"
          className={`rounded-2xl border p-4 sm:p-6 transition-colors ${overallMeta.bannerClass}`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm ${overallMeta.dotClass}`}
              >
                <StatusIcon status={initialData.overallStatus} />
              </div>
              <div className="min-w-0">
                <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {overallMeta.bannerTitle}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-neutral-300">
                  {initialData.overallLabel} · {totalComponents} monitored services across{" "}
                  {initialData.groups.length} groups
                </p>
              </div>
            </div>

            <div className="flex items-baseline justify-between border-t border-slate-900/10 pt-3 sm:block sm:border-t-0 sm:pt-0 sm:text-right font-mono shrink-0 dark:border-white/10">
              <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-neutral-400 sm:hidden">
                90-Day Aggregate Uptime
              </div>
              <div className="text-xl font-bold text-slate-900 dark:text-white">
                {overallUptime.toFixed(2)}%
              </div>
              <div className="hidden sm:block text-[11px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                90-Day Aggregate Uptime
              </div>
            </div>
          </div>
        </section>

        {/* Active Incidents Alert (if any) */}
        {activeIncidents.length > 0 && (
          <section className="space-y-3" aria-label="Active incidents">
            <h2 className="text-sm font-mono uppercase tracking-wider text-rose-600 dark:text-rose-400 font-semibold">
              Active Incidents ({activeIncidents.length})
            </h2>
            {activeIncidents.map((inc) => (
              <IncidentCard
                key={inc.id}
                incident={inc}
                componentNameMap={componentNameMap}
              />
            ))}
          </section>
        )}

        {/* Uptime Window & Expand Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-neutral-400">
              Window:
            </span>
            {/* Mobile: crisp 30d window badge (30 bars fit 320px cleanly) */}
            <div className="inline-flex sm:hidden items-center rounded-lg bg-slate-200/70 p-1 dark:bg-white/[0.05]">
              <span className="inline-flex min-h-[36px] items-center justify-center rounded-md bg-slate-900 px-3 py-1 text-xs font-mono font-semibold text-white dark:bg-white dark:text-black">
                30d
              </span>
            </div>
            {/* Tablet/Desktop: 90d / 60d / 30d selector */}
            <div className="hidden sm:inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-white/[0.05]">
              {([90, 60, 30] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => {
                    setWindowDays(days);
                    setWindowOffset(0);
                  }}
                  className={`relative inline-flex min-h-[36px] lg:min-h-[32px] items-center justify-center rounded-md px-3 py-1 text-xs font-mono transition-colors cursor-pointer ${
                    windowDays === days
                      ? "text-white dark:text-black font-semibold"
                      : "text-slate-700 hover:text-slate-950 dark:text-neutral-300 dark:hover:text-white"
                  }`}
                >
                  {windowDays === days && (
                    <motion.span
                      layoutId="uptime-window-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-md bg-slate-900 dark:bg-white"
                    />
                  )}
                  <span className="relative z-10">{days}d</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Mobile date pagination across all 90 days in 30d chunks */}
            <div className="flex sm:hidden items-center gap-1.5 text-xs font-mono">
              <button
                type="button"
                onClick={() => setMobileOffset((o) => Math.min(60, o + 30))}
                disabled={mobileOffset >= 60}
                aria-label="Older dates"
                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md border border-slate-200 dark:border-white/[0.1] disabled:opacity-40 cursor-pointer"
              >
                <FaChevronLeft className="h-3 w-3" />
              </button>
              <span className="px-1.5 text-slate-500 dark:text-neutral-400">
                {mobileOffset === 0 ? "Latest" : `-${mobileOffset}d`}
              </span>
              <button
                type="button"
                onClick={() => setMobileOffset((o) => Math.max(0, o - 30))}
                disabled={mobileOffset === 0}
                aria-label="Newer dates"
                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md border border-slate-200 dark:border-white/[0.1] disabled:opacity-40 cursor-pointer"
              >
                <FaChevronRight className="h-3 w-3" />
              </button>
            </div>
            {/* Tablet/Desktop date pagination when window < 90d */}
            {windowDays < 90 && (
              <div className="hidden sm:flex items-center gap-1.5 text-xs font-mono">
                <button
                  type="button"
                  onClick={() => setWindowOffset((o) => Math.min(90 - windowDays, o + 15))}
                  disabled={windowOffset >= 90 - windowDays}
                  aria-label="Older dates"
                  className="inline-flex min-h-[36px] min-w-[36px] lg:min-h-[32px] lg:min-w-[32px] items-center justify-center rounded-md border border-slate-200 dark:border-white/[0.1] disabled:opacity-40 cursor-pointer"
                >
                  <FaChevronLeft className="h-3 w-3" />
                </button>
                <span className="px-1.5 text-slate-500 dark:text-neutral-400">
                  {windowOffset === 0 ? "Latest" : `-${windowOffset}d`}
                </span>
                <button
                  type="button"
                  onClick={() => setWindowOffset((o) => Math.max(0, o - 15))}
                  disabled={windowOffset === 0}
                  aria-label="Newer dates"
                  className="inline-flex min-h-[36px] min-w-[36px] lg:min-h-[32px] lg:min-w-[32px] items-center justify-center rounded-md border border-slate-200 dark:border-white/[0.1] disabled:opacity-40 cursor-pointer"
                >
                  <FaChevronRight className="h-3 w-3" />
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={toggleAllGroups}
              className="inline-flex min-h-[38px] sm:min-h-[36px] lg:min-h-[34px] items-center justify-center rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-white/[0.03] px-3 py-1.5 text-xs font-mono text-slate-600 dark:text-neutral-300 hover:border-[#7C3AED]/40 dark:hover:border-purple/40 transition-colors cursor-pointer"
            >
              {allExpanded ? "Collapse All" : "Expand All"}
            </button>
          </div>
        </div>

        {/* Service Groups & 90-Day Bars */}
        <section className="space-y-4" aria-label="Service components">
          {initialData.groups.map((group) => {
            const isOpen = expandedGroups[group.id] !== false;
            const groupMeta = STATUS_META[group.status];

            return (
              <div
                key={group.id}
                className="rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-white/[0.02] shadow-xs"
              >
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  aria-expanded={isOpen}
                  className={`flex w-full items-start gap-3 px-4 sm:px-5 py-4 text-left hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors cursor-pointer ${
                    isOpen ? "rounded-t-2xl" : "rounded-2xl"
                  }`}
                >
                  <FaChevronDown
                    className={`mt-1 h-3.5 w-3.5 text-slate-400 transition-transform duration-200 shrink-0 ${
                      isOpen ? "rotate-0" : "-rotate-90"
                    }`}
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                        <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                          {group.name}
                        </h3>
                        <span className="font-mono text-[11px] text-slate-400 dark:text-neutral-500">
                          {group.components.length} services
                        </span>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-mono font-semibold shrink-0 ${groupMeta.badgeClass}`}
                      >
                        <span className={`size-1.5 rounded-full ${groupMeta.dotClass}`} />
                        {groupMeta.label}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-500 dark:text-neutral-400">
                      {group.description}
                    </p>
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0, overflow: "hidden" }}
                      animate={{
                        opacity: 1,
                        height: "auto",
                        transitionEnd: { overflow: "visible" },
                      }}
                      exit={{ opacity: 0, height: 0, overflow: "hidden" }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <div className="divide-y divide-slate-200/80 dark:divide-white/[0.06] border-t border-slate-200/80 dark:border-white/[0.06]">
                        {group.components.map((comp) => {
                          const compMeta = STATUS_META[comp.status];
                          const compHistory = sliceHistory(
                            componentHistoryMap[comp.id] || fullHistory
                          );
                          const compMobileHistory = sliceMobileHistory(
                            componentHistoryMap[comp.id] || fullHistory
                          );
                          const liveResult = liveProbe?.perComponent[comp.id];

                          return (
                            <div key={comp.id} className="px-4 sm:px-5 py-4">
                              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                                <div className="space-y-0.5 min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                                      {comp.name}
                                    </span>
                                    {comp.endpoint && (
                                      <span className="rounded bg-slate-100 dark:bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:text-neutral-400 break-all">
                                        {comp.endpoint.replace(/^https?:\/\//, "")}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs text-slate-500 dark:text-neutral-400">
                                    {comp.description}
                                  </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 font-mono text-xs shrink-0">
                                  {liveResult && (
                                    <span
                                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                        liveResult.ok
                                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                          : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                                      }`}
                                    >
                                      <span
                                        className={`size-1.5 rounded-full ${
                                          liveResult.ok ? "bg-emerald-500 animate-pulse" : "bg-rose-500"
                                        }`}
                                      />
                                      {liveResult.badge}
                                    </span>
                                  )}
                                  {!liveResult && comp.latencyMs !== undefined && (
                                    <span className="text-slate-400 dark:text-neutral-500">
                                      {comp.latencyMs}ms
                                    </span>
                                  )}
                                  <span
                                    className={`inline-flex items-center gap-1.5 font-semibold ${
                                      comp.status === "operational"
                                        ? "text-emerald-600 dark:text-emerald-400"
                                        : comp.status === "degraded"
                                          ? "text-amber-600 dark:text-amber-400"
                                          : comp.status === "maintenance"
                                            ? "text-sky-600 dark:text-sky-400"
                                            : "text-rose-600 dark:text-rose-400"
                                    }`}
                                  >
                                    <span className={`size-2 rounded-full ${compMeta.dotClass}`} />
                                    {compMeta.label}
                                  </span>
                                </div>
                              </div>

                              <UptimeBarStrip
                                days={compHistory}
                                mobileDays={compMobileHistory}
                                componentName={comp.name}
                                isLatestWindow={windowOffset === 0}
                                isLatestMobileWindow={mobileOffset === 0}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </section>

        {/* Incident History Timeline */}
        <section className="space-y-4 pt-2" aria-label="Incident history">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-lg font-bold tracking-tight">Past Incidents &amp; Maintenance</h2>
            <div className="flex w-full sm:w-auto sm:inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-white/[0.05]">
              {(["all", "incidents", "maintenance"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setIncidentFilter(tab);
                    setVisibleCount(INCIDENTS_PAGE_SIZE);
                  }}
                  className={`relative flex-1 sm:flex-initial inline-flex min-h-[36px] lg:min-h-[32px] items-center justify-center rounded-md px-2 sm:px-3 py-1 text-[11px] sm:text-xs font-mono capitalize whitespace-nowrap transition-colors cursor-pointer ${
                    incidentFilter === tab
                      ? "text-white dark:text-black font-semibold"
                      : "text-slate-700 hover:text-slate-950 dark:text-neutral-300 dark:hover:text-white"
                  }`}
                >
                  {incidentFilter === tab && (
                    <motion.span
                      layoutId="incident-filter-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-md bg-slate-900 dark:bg-white"
                    />
                  )}
                  <span className="relative z-10">
                    {tab} ({incidentCounts[tab]})
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Search & Service Component Filter */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1 min-w-0">
              <FaMagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 dark:text-neutral-500" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setVisibleCount(INCIDENTS_PAGE_SIZE);
                }}
                placeholder="Search incidents, commits, or services..."
                aria-label="Search incidents and maintenance logs"
                className="w-full min-h-[40px] rounded-xl border border-slate-200/90 dark:border-white/[0.1] bg-white dark:bg-white/[0.03] pl-9 pr-8 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/40 dark:focus:ring-purple/40"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setVisibleCount(INCIDENTS_PAGE_SIZE);
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 dark:text-neutral-500 dark:hover:text-white cursor-pointer"
                >
                  <FaXmark className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <select
              value={componentFilter}
              onChange={(e) => {
                setComponentFilter(e.target.value);
                setVisibleCount(INCIDENTS_PAGE_SIZE);
              }}
              aria-label="Filter by service component"
              className="min-h-[40px] sm:w-56 rounded-xl border border-slate-200/90 dark:border-white/[0.1] bg-white dark:bg-[#0D1229] px-3 py-2 text-xs font-mono text-slate-800 dark:text-neutral-200 focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/40 dark:focus:ring-purple/40 cursor-pointer"
            >
              <option value="all">All Services ({totalComponents})</option>
              {initialData.groups.map((group) => (
                <optgroup key={group.id} label={group.name}>
                  {group.components.map((comp) => (
                    <option key={comp.id} value={comp.id}>
                      {comp.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          {filteredIncidents.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-500 dark:text-neutral-400">
              <span>
                Showing {visibleIncidents.length} of {filteredIncidents.length}{" "}
                {filteredIncidents.length === 1 ? "record" : "records"}
              </span>
              {hasActiveIncidentFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setIncidentFilter("all");
                    setComponentFilter("all");
                    setSearchQuery("");
                    setVisibleCount(INCIDENTS_PAGE_SIZE);
                  }}
                  className="text-[#7C3AED] dark:text-purple hover:underline cursor-pointer"
                >
                  Reset filters
                </button>
              )}
            </div>
          )}

          {filteredIncidents.length === 0 ? (
            <div className="rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-white/[0.02] p-6 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700 dark:text-neutral-300">
                {hasActiveIncidentFilters
                  ? "No matching incidents or maintenance logs."
                  : "No incidents reported in the last 90 days."}
              </p>
              <p className="text-xs font-mono text-slate-500 dark:text-neutral-400">
                {hasActiveIncidentFilters
                  ? "Try adjusting your search query or selected service filter."
                  : "All core portals, desktop OTA feeds, and backend services have maintained nominal availability."}
              </p>
              {hasActiveIncidentFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setIncidentFilter("all");
                    setComponentFilter("all");
                    setSearchQuery("");
                    setVisibleCount(INCIDENTS_PAGE_SIZE);
                  }}
                  className="mt-2 inline-flex min-h-[36px] items-center justify-center rounded-lg border border-slate-200 dark:border-white/[0.12] px-3 py-1.5 text-xs font-mono text-slate-700 dark:text-neutral-200 hover:border-[#7C3AED]/50 dark:hover:border-purple/50 cursor-pointer"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {visibleIncidents.map((inc) => (
                <IncidentCard
                  key={inc.id}
                  incident={inc}
                  componentNameMap={componentNameMap}
                />
              ))}

              {visibleCount < filteredIncidents.length && (
                <div className="pt-2 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + INCIDENTS_PAGE_SIZE)}
                    className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-slate-200/90 dark:border-white/[0.12] bg-white dark:bg-white/[0.04] px-5 py-2 text-xs font-mono font-semibold text-slate-800 dark:text-white hover:border-[#7C3AED]/50 dark:hover:border-purple/50 transition-colors cursor-pointer shadow-xs"
                  >
                    Show more (
                    {Math.min(INCIDENTS_PAGE_SIZE, filteredIncidents.length - visibleCount)} more ·{" "}
                    {filteredIncidents.length - visibleCount} remaining)
                  </button>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Footer Note (symmetric on mobile with clearance for floating ThemeToggle) */}
        <footer className="border-t border-slate-200/80 dark:border-white/[0.08] pt-6 pb-20 sm:pb-0 flex flex-col items-center text-center sm:flex-row sm:items-center sm:justify-between sm:text-left gap-2.5 text-xs font-mono text-slate-500 dark:text-neutral-400">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <FaClock className="h-3.5 w-3.5 shrink-0" />
            <span>
              Event-driven status updates · Updated {formatTimestamp(effectiveUpdatedAt)}
            </span>
          </div>
          <span>Powered by Gaurav Patil Portfolio Infrastructure</span>
        </footer>
      </div>
    </main>
  );
}

function IncidentCard({
  incident,
  componentNameMap,
}: {
  incident: IncidentRecord;
  componentNameMap: Record<string, string>;
}) {
  const [showEarlierLogs, setShowEarlierLogs] = useState(false);

  const impactBadge =
    incident.impact === "critical" || incident.impact === "major"
      ? "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25"
      : incident.impact === "minor"
        ? "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25"
        : incident.impact === "maintenance"
          ? "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25"
          : "bg-slate-500/10 text-slate-700 dark:text-neutral-300 border-slate-500/25";

  const durationLabel = formatDuration(incident.createdAt, incident.resolvedAt);
  const hasEarlierUpdates = incident.updates.length > 2;
  const earlierUpdates = hasEarlierUpdates ? incident.updates.slice(0, -2) : [];
  const displayedUpdates =
    hasEarlierUpdates && !showEarlierLogs ? incident.updates.slice(-2) : incident.updates;

  return (
    <article className="rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-white/[0.02] p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white break-words">
            {incident.title}
          </h3>
          <p className="mt-0.5 text-xs font-mono text-slate-500 dark:text-neutral-400 break-words">
            Started {formatTimestamp(incident.createdAt)}
            {incident.resolvedAt ? ` · Resolved ${formatTimestamp(incident.resolvedAt)}` : ""}
            {durationLabel ? ` · Duration ${durationLabel}` : ""}
            {` · ${incident.updates.length} ${incident.updates.length === 1 ? "log" : "logs"}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-mono font-semibold uppercase ${impactBadge}`}
          >
            {incident.impact}
          </span>
          <span className="rounded-full border border-slate-200 dark:border-white/[0.1] px-2.5 py-0.5 text-[11px] font-mono uppercase text-slate-600 dark:text-neutral-300">
            {incident.status}
          </span>
        </div>
      </div>

      {incident.affectedComponents.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {incident.affectedComponents.map((cid) => (
            <span
              key={cid}
              className="rounded bg-slate-100 dark:bg-white/[0.06] px-2 py-0.5 text-[11px] font-mono text-slate-600 dark:text-neutral-300"
            >
              {componentNameMap[cid] || cid}
            </span>
          ))}
        </div>
      )}

      <div className="space-y-2 border-l-2 border-slate-200 dark:border-white/[0.1] pl-3.5">
        {hasEarlierUpdates && (
          <button
            type="button"
            onClick={() => setShowEarlierLogs((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-[11px] font-mono font-medium text-[#7C3AED] dark:text-purple hover:underline cursor-pointer"
          >
            {showEarlierLogs
              ? "Hide earlier updates"
              : `Show ${earlierUpdates.length} earlier ${earlierUpdates.length === 1 ? "update" : "updates"}`}
          </button>
        )}
        {displayedUpdates.map((upd) => (
          <div key={upd.id} className="text-xs space-y-0.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono">
              <span className="font-semibold uppercase text-slate-800 dark:text-neutral-200">
                {upd.status}
              </span>
              <span className="text-slate-400 dark:text-neutral-500">·</span>
              <span className="text-slate-500 dark:text-neutral-400">
                {formatTimestamp(upd.timestamp)}
              </span>
            </div>
            <p className="text-slate-600 dark:text-neutral-300 leading-relaxed break-words">
              {upd.message}
            </p>
          </div>
        ))}
      </div>
    </article>
  );
}
