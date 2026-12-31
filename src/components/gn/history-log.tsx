"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  History,
  Loader2,
  Mail,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { ConfirmModal } from "@/components/gn/confirm-modal";
import type {
  HistoryCategory,
  HistoryEvent,
} from "@/lib/gn/history-store";
import { fetchWithTimeout } from "@/lib/gn/resilience";

type FilterId = "all" | HistoryCategory | "errors";

const CATEGORY_ICON: Record<HistoryCategory, typeof Mail> = {
  email: Mail,
  auth: Shield,
  list: Users,
  system: History,
};

const STATUS_DOT: Record<HistoryEvent["status"], string> = {
  ok: "bg-emerald-500",
  warn: "bg-amber-500",
  error: "bg-red-500",
};

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
}

export function HistoryLog({
  refreshSignal = 0,
}: {
  refreshSignal?: number;
}) {
  const [events, setEvents] = useState<HistoryEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterId>("all");
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchWithTimeout("/api/gn/history", { method: "GET" }, 6000);
      const json = (await res.json()) as {
        ok?: boolean;
        events?: HistoryEvent[];
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || "Could not load activity history.");
        return;
      }
      setEvents(Array.isArray(json.events) ? json.events : []);
    } catch {
      setErrorMsg("Network error loading history.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const fetchInitial = async () => {
      try {
        const res = await fetchWithTimeout("/api/gn/history", { method: "GET" }, 6000);
        const json = (await res.json()) as {
          ok?: boolean;
          events?: HistoryEvent[];
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok || !json.ok) {
          setErrorMsg(json.error || "Could not load activity history.");
          return;
        }
        setEvents(Array.isArray(json.events) ? json.events : []);
      } catch {
        if (!cancelled) setErrorMsg("Network error loading history.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void fetchInitial();
    return () => {
      cancelled = true;
    };
  }, [refreshSignal]);

  const handleClearAll = async () => {
    setConfirmClearOpen(false);
    setClearing(true);
    setErrorMsg(null);
    try {
      const res = await fetchWithTimeout("/api/gn/history", { method: "DELETE" }, 6000);
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || "Could not clear logs.");
        return;
      }
      setEvents([]);
      setExpandedId(null);
    } catch {
      setErrorMsg("Network error clearing logs.");
    } finally {
      setClearing(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((event) => {
      if (filter === "errors" && event.status === "ok") return false;
      if (filter !== "all" && filter !== "errors" && event.category !== filter) {
        return false;
      }
      if (!q) return true;
      return (
        event.summary.toLowerCase().includes(q) ||
        event.action.toLowerCase().includes(q) ||
        (event.detail?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [events, filter, search]);

  const errorCount = useMemo(
    () => events.filter((e) => e.status !== "ok").length,
    [events],
  );

  const filterOptions: { id: FilterId; label: string; count?: number }[] = [
    { id: "all", label: "All", count: events.length },
    { id: "email", label: "Emails" },
    { id: "auth", label: "Auth" },
    { id: "list", label: "List" },
    { id: "errors", label: "Issues", count: errorCount > 0 ? errorCount : undefined },
  ];

  return (
    <div className="flex min-h-0 flex-1 flex-col p-4 sm:p-5 lg:px-7 lg:py-4">
      {/* Top Controls */}
      <div className="mb-3.5 flex shrink-0 flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:pb-0">
          {filterOptions.map((opt) => {
            const active = filter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
                }`}
              >
                <span>{opt.label}</span>
                {typeof opt.count === "number" ? (
                  <span
                    className={`font-mono text-[9.5px] tabular-nums ${
                      active ? "text-[var(--accent-fg)]/75" : "text-[var(--fg-subtle)]"
                    }`}
                  >
                    {opt.count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1 sm:w-52 sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--fg-subtle)]" />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Filter logs…"
              className="h-8 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] pr-7 pl-8 text-xs text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:border-[var(--border-strong)] focus:outline-none"
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-[var(--fg-subtle)] hover:text-[var(--fg)]"
              >
                <X className="h-3 w-3" />
              </button>
            ) : null}
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => void loadHistory()}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 text-[11px] font-medium text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] disabled:opacity-50"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>

          {events.length > 0 ? (
            <button
              type="button"
              disabled={clearing}
              onClick={() => setConfirmClearOpen(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 text-[11px] font-medium text-[var(--fg-muted)] transition-colors hover:border-red-400/50 hover:text-red-500 disabled:opacity-50"
            >
              <Trash2 className="h-3 w-3" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          ) : null}
        </div>
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="mb-3 rounded-lg border border-amber-400/40 bg-[var(--warn-soft)] px-3 py-2 text-[11px] text-[var(--warn)]"
        >
          {errorMsg}
        </div>
      ) : null}

      {/* Scrollable Log Timeline */}
      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        {loading && events.length === 0 ? (
          <div className="flex h-48 items-center justify-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] text-xs text-[var(--fg-subtle)]">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Loading activity logs…</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex h-48 flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-[var(--border)] text-center">
            <History className="h-5 w-5 text-[var(--fg-subtle)]" />
            <p className="text-xs font-medium text-[var(--fg)]">No log entries yet</p>
            <p className="text-[11px] text-[var(--fg-subtle)]">
              Sends, logins, lockouts, and list updates will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)]">
            {filtered.map((event) => {
              const Icon = CATEGORY_ICON[event.category] ?? History;
              const isOpen = expandedId === event.id;
              const hasExtra = Boolean(event.detail || event.meta);

              return (
                <div key={event.id} className="transition-colors hover:bg-[var(--surface)]">
                  <button
                    type="button"
                    onClick={() => hasExtra && setExpandedId(isOpen ? null : event.id)}
                    className={`flex w-full items-start gap-3 px-3.5 py-2.5 text-left ${
                      hasExtra ? "cursor-pointer" : "cursor-default"
                    }`}
                  >
                    <span className="relative mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)]">
                      <Icon className="h-3 w-3" />
                      <span
                        aria-hidden="true"
                        className={`absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full ring-2 ring-[var(--surface-elevated)] ${STATUS_DOT[event.status]}`}
                      />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
                        <span className="min-w-0 break-words text-xs font-medium text-[var(--fg)]">
                          {event.summary}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] text-[var(--fg-subtle)] tabular-nums">
                          {formatTime(event.at)}
                        </span>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10px] text-[var(--fg-subtle)]">
                        <span className="font-mono uppercase tracking-wider">
                          {event.category}
                        </span>
                        <span>·</span>
                        <span className="font-mono">{event.action}</span>
                        {event.meta?.provider ? (
                          <>
                            <span>·</span>
                            <span className="font-mono">{String(event.meta.provider)}</span>
                          </>
                        ) : null}
                      </div>
                    </div>
                  </button>

                  {isOpen && hasExtra ? (
                    <div className="border-t border-[var(--border)]/60 bg-[var(--surface)] px-3.5 py-2.5 pl-12 text-[11px]">
                      {event.detail ? (
                        <p className="break-words text-[var(--fg-muted)]">{event.detail}</p>
                      ) : null}
                      {event.meta ? (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {Object.entries(event.meta).map(([k, v]) => (
                            <span
                              key={k}
                              className="rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] px-2 py-0.5 font-mono text-[10px] text-[var(--fg-muted)]"
                            >
                              {k}: {String(v)}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmModal
        open={confirmClearOpen}
        title="Clear activity history?"
        description="This permanently deletes all saved audit logs from the console."
        confirmLabel="Clear logs"
        tone="danger"
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={() => void handleClearAll()}
      />
    </div>
  );
}
