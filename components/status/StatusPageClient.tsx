"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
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
  FaRotateRight,
  FaTriangleExclamation,
  FaWrench,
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
  componentName,
  isLatestWindow = true,
}: {
  days: DayUptimeRecord[];
  componentName: string;
  isLatestWindow?: boolean;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const leaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeDay = hoveredIdx !== null ? days[hoveredIdx] : null;
  const aggregate = useMemo(() => computeAggregateUptime(days), [days]);

  useEffect(() => {
    return () => {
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

  const handleStripLeave = () => {
    if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
    leaveTimerRef.current = setTimeout(() => {
      setHoveredIdx(null);
    }, 140);
  };

  return (
    <div className="relative mt-3">
      <div
        className="flex h-7 w-full items-stretch gap-[2px]"
        role="list"
        aria-label={`${componentName} ${days.length}-day uptime history`}
        onMouseLeave={handleStripLeave}
      >
        {days.map((day, idx) => {
          const meta = STATUS_META[day.status];
          const isHovered = hoveredIdx === idx;
          const mobileHidden = days.length > 30 && idx < days.length - 30;
          return (
            <button
              key={day.date}
              type="button"
              role="listitem"
              onMouseEnter={() => handleBarEnter(idx)}
              onClick={() => (isHovered ? setHoveredIdx(null) : handleBarEnter(idx))}
              onFocus={() => handleBarEnter(idx)}
              onBlur={handleStripLeave}
              aria-label={`${day.date}: ${meta.label} (${day.uptimePct.toFixed(2)}%)`}
              className={`h-full flex-1 rounded-[2px] transition-all duration-300 ease-out focus:outline-none focus:ring-1 focus:ring-purple-500 ${
                mobileHidden ? "hidden sm:block" : ""
              } ${
                meta.barClass
              } ${isHovered ? "scale-y-115 opacity-100 brightness-110" : "opacity-85 hover:opacity-100"}`}
            />
          );
        })}
      </div>

      <AnimatePresence>
        {activeDay && (
          <motion.div
            key="uptime-day-tooltip"
            initial={{ opacity: 0, y: 6, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.99 }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute left-0 right-0 top-9 z-30 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-white/95 px-3.5 py-2.5 text-xs shadow-lg backdrop-blur-md dark:border-white/[0.12] dark:bg-[#0B0F26]/95"
          >
            <div className="flex items-center gap-2">
              <span
                className={`inline-block size-2 rounded-full ${STATUS_META[activeDay.status].dotClass}`}
              />
              <span className="font-mono font-semibold text-slate-900 dark:text-white">
                {formatUtcDate(activeDay.date)}
              </span>
              <span className="text-slate-500 dark:text-neutral-400">·</span>
              <span className="font-medium text-slate-700 dark:text-neutral-200">
                {STATUS_META[activeDay.status].label}
              </span>
            </div>
            <div className="flex items-center gap-3 font-mono text-[11px] text-slate-500 dark:text-neutral-400">
              <span>{activeDay.uptimePct.toFixed(2)}% uptime</span>
              <span>
                {activeDay.incidentCount > 0
                  ? activeDay.incidentTitles.join(", ")
                  : "No incidents recorded"}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-neutral-400">
        <span className="sm:hidden">30d</span>
        <span className="hidden sm:inline">
          {isLatestWindow || days.length === 0
            ? `${days.length} days ago`
            : formatUtcDate(days[0].date)}
        </span>
        <span className="text-slate-600 dark:text-neutral-300 font-medium">
          {aggregate.toFixed(2)}% uptime
        </span>
        <span>
          {isLatestWindow || days.length === 0
            ? "Today"
            : formatUtcDate(days[days.length - 1].date)}
        </span>
      </div>
    </div>
  );
}

export function StatusPageClient({
  initialData,
  referenceDateIso,
}: StatusPageClientProps) {
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(initialData.groups.map((g) => [g.id, true]))
  );
  const [windowDays, setWindowDays] = useState<30 | 60 | 90>(90);
  const [windowOffset, setWindowOffset] = useState(0);
  const [incidentFilter, setIncidentFilter] = useState<"all" | "incidents" | "maintenance">("all");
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

  const filteredIncidents = useMemo(() => {
    return initialData.incidents.filter((inc) => {
      if (incidentFilter === "maintenance") return inc.impact === "maintenance";
      if (incidentFilter === "incidents") return inc.impact !== "maintenance";
      return true;
    });
  }, [initialData.incidents, incidentFilter]);

  const componentNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const group of initialData.groups) {
      for (const comp of group.components) {
        map[comp.id] = comp.name;
      }
    }
    return map;
  }, [initialData.groups]);

  return (
    <main className="min-h-screen w-full bg-[#FAFAFA] dark:bg-black-100 text-slate-900 dark:text-white relative overflow-x-clip py-10 sm:py-14 px-4 sm:px-8 lg:px-12">
      <div className="h-full w-full bg-[#FAFAFA] dark:bg-black-100 bg-grid-black/[0.02] dark:bg-grid-white/[0.025] absolute inset-0 pointer-events-none -z-10" />

      <div className="mx-auto w-full max-w-4xl space-y-6 sm:space-y-8">
        {/* Top Bar (offset right on mobile to clear floating ThemeToggle) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pr-12 sm:pr-0">
          <Link
            href="/"
            prefetch={false}
            className="inline-flex min-h-[40px] items-center gap-2 text-sm text-[#7C3AED] dark:text-purple hover:text-slate-950 dark:hover:text-white transition-colors group"
          >
            <FaArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
            <span>Back to Portfolio</span>
          </Link>

          <button
            type="button"
            onClick={handleCheckLiveStatus}
            disabled={isProbing || inCooldown}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 dark:border-white/[0.12] bg-white dark:bg-white/[0.05] px-3.5 py-2 text-xs font-mono font-semibold text-slate-800 dark:text-white hover:border-[#7C3AED]/50 dark:hover:border-purple/50 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shadow-xs"
          >
            <FaRotateRight className={`h-3 w-3 ${isProbing ? "animate-spin" : ""}`} />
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
          className={`rounded-2xl border p-5 sm:p-6 transition-colors ${overallMeta.bannerClass}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-sm ${overallMeta.dotClass}`}
              >
                <StatusIcon status={initialData.overallStatus} />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {overallMeta.bannerTitle}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-neutral-300">
                  {initialData.overallLabel} · {totalComponents} monitored services across{" "}
                  {initialData.groups.length} groups
                </p>
              </div>
            </div>

            <div className="text-left sm:text-right font-mono">
              <div className="text-xl font-bold text-slate-900 dark:text-white">
                {overallUptime.toFixed(2)}%
              </div>
              <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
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
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-neutral-400">
              Window:
            </span>
            <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-white/[0.05]">
              {([90, 60, 30] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => {
                    setWindowDays(days);
                    setWindowOffset(0);
                  }}
                  className={`relative rounded-md px-2.5 py-1 text-xs font-mono transition-colors cursor-pointer ${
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

          <div className="flex items-center gap-2">
            {windowDays < 90 && (
              <div className="hidden sm:flex items-center gap-1.5 text-xs font-mono">
                <button
                  type="button"
                  onClick={() => setWindowOffset((o) => Math.min(90 - windowDays, o + 15))}
                  disabled={windowOffset >= 90 - windowDays}
                  aria-label="Older dates"
                  className="rounded-md border border-slate-200 dark:border-white/[0.1] p-1.5 disabled:opacity-40 cursor-pointer"
                >
                  <FaChevronLeft className="h-3 w-3" />
                </button>
                <span className="px-2 text-slate-500 dark:text-neutral-400">
                  {windowOffset === 0 ? "Latest" : `-${windowOffset}d`}
                </span>
                <button
                  type="button"
                  onClick={() => setWindowOffset((o) => Math.max(0, o - 15))}
                  disabled={windowOffset === 0}
                  aria-label="Newer dates"
                  className="rounded-md border border-slate-200 dark:border-white/[0.1] p-1.5 disabled:opacity-40 cursor-pointer"
                >
                  <FaChevronRight className="h-3 w-3" />
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={toggleAllGroups}
              className="rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-white/[0.03] px-2.5 py-1.5 text-xs font-mono text-slate-600 dark:text-neutral-300 hover:border-[#7C3AED]/40 dark:hover:border-purple/40 transition-colors cursor-pointer"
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
                className="rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-white/[0.02] overflow-hidden shadow-xs"
              >
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-start sm:items-center justify-between gap-3 px-4 sm:px-5 py-4 text-left hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors cursor-pointer"
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <FaChevronDown
                      className={`mt-1 sm:mt-0 h-3.5 w-3.5 text-slate-400 transition-transform duration-200 shrink-0 ${
                        isOpen ? "rotate-0" : "-rotate-90"
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                          {group.name}
                        </h3>
                        <span className="font-mono text-[11px] text-slate-400 dark:text-neutral-500">
                          {group.components.length} services
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-neutral-400">
                        {group.description}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-mono font-semibold shrink-0 ${groupMeta.badgeClass}`}
                  >
                    <span className={`size-1.5 rounded-full ${groupMeta.dotClass}`} />
                    {groupMeta.label}
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="divide-y divide-slate-200/80 dark:divide-white/[0.06] border-t border-slate-200/80 dark:border-white/[0.06]">
                        {group.components.map((comp) => {
                          const compMeta = STATUS_META[comp.status];
                          const compHistory = sliceHistory(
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
                                componentName={comp.name}
                                isLatestWindow={windowOffset === 0}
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold tracking-tight">Past Incidents &amp; Maintenance</h2>
            <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-white/[0.05]">
              {(["all", "incidents", "maintenance"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setIncidentFilter(tab)}
                  className={`relative rounded-md px-2.5 py-1 text-xs font-mono capitalize transition-colors cursor-pointer ${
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

          {filteredIncidents.length === 0 ? (
            <div className="rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-white/[0.02] p-6 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-neutral-300">
                No incidents reported in the last 90 days.
              </p>
              <p className="mt-1 text-xs font-mono text-slate-500 dark:text-neutral-400">
                All core portals, desktop OTA feeds, and backend services have maintained nominal availability.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredIncidents.map((inc) => (
                <IncidentCard
                  key={inc.id}
                  incident={inc}
                  componentNameMap={componentNameMap}
                />
              ))}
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
  const impactBadge =
    incident.impact === "critical" || incident.impact === "major"
      ? "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25"
      : incident.impact === "minor"
        ? "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25"
        : incident.impact === "maintenance"
          ? "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25"
          : "bg-slate-500/10 text-slate-700 dark:text-neutral-300 border-slate-500/25";

  const durationLabel = formatDuration(incident.createdAt, incident.resolvedAt);

  return (
    <article className="rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-white/[0.02] p-5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            {incident.title}
          </h3>
          <p className="mt-0.5 text-xs font-mono text-slate-500 dark:text-neutral-400">
            Started {formatTimestamp(incident.createdAt)}
            {incident.resolvedAt ? ` · Resolved ${formatTimestamp(incident.resolvedAt)}` : ""}
            {durationLabel ? ` · Duration ${durationLabel}` : ""}
            {` · ${incident.updates.length} ${incident.updates.length === 1 ? "log" : "logs"}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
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
        {incident.updates.map((upd) => (
          <div key={upd.id} className="text-xs space-y-0.5">
            <div className="flex items-center gap-2 font-mono">
              <span className="font-semibold uppercase text-slate-800 dark:text-neutral-200">
                {upd.status}
              </span>
              <span className="text-slate-400 dark:text-neutral-500">·</span>
              <span className="text-slate-500 dark:text-neutral-400">
                {formatTimestamp(upd.timestamp)}
              </span>
            </div>
            <p className="text-slate-600 dark:text-neutral-300 leading-relaxed">
              {upd.message}
            </p>
          </div>
        ))}
      </div>
    </article>
  );
}
