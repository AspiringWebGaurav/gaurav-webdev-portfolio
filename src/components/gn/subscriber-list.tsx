"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  Trash2,
  UserMinus,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { ConfirmModal } from "@/components/gn/confirm-modal";
import { GlassLoader } from "@/components/gn/ui/glass-loader";
import type { SubscriberItem, SubscriberStatus } from "@/lib/gn/firebase-rest";
import {
  CircuitBreaker,
  CircuitOpenError,
  fetchWithTimeout,
  type CircuitSnapshot,
} from "@/lib/gn/resilience";

type ListFilter = "all" | "active" | "unsubscribed";

const EMAIL_RE = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,24}$/i;
const CHANNEL_NAME = "gn-subscribers";
const CLIENT_TIMEOUT_MS = 6000;
const STORAGE_LIST_UI_KEY = "gn-list-ui-v1";

interface SubscribersApiResponse {
  ok: boolean;
  configured?: boolean;
  subscribers?: SubscriberItem[];
  syncedAt?: string;
  error?: string;
}

function formatShortDate(iso?: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "2-digit",
  });
}

type PendingListAction =
  | { type: "add"; email: string }
  | { type: "sync" }
  | { type: "toggle"; item: SubscriberItem; nextStatus: SubscriberStatus }
  | { type: "delete"; item: SubscriberItem };

export function SubscriberList({
  refreshSignal = 0,
  selectedEmails = [],
  onSelectionChange,
  onIssueSelected,
  onCountChange,
  onSendTest,
}: {
  refreshSignal?: number;
  selectedEmails?: string[];
  onSelectionChange?: (emails: string[]) => void;
  onIssueSelected?: (emails: string[]) => void;
  onCountChange?: (total: number) => void;
  onSendTest?: (email: string) => void;
}) {
  const [subscribers, setSubscribers] = useState<SubscriberItem[]>([]);
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [circuit, setCircuit] = useState<CircuitSnapshot>({
    state: "closed",
    failures: 0,
    nextRetryAt: null,
    lastError: null,
  });
  const [filter, setFilter] = useState<ListFilter>("active");
  const [search, setSearch] = useState("");
  const [listUiHydrated, setListUiHydrated] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [adding, setAdding] = useState(false);
  const [addFeedback, setAddFeedback] = useState<{
    tone: "ok" | "error";
    text: string;
  } | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncingPortfolio, setSyncingPortfolio] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingListAction | null>(
    null,
  );
  const [internalSelected, setInternalSelected] = useState<string[]>([]);
  const activeSelected = onSelectionChange ? selectedEmails : internalSelected;
  const setSelected = (next: string[]) => {
    if (onSelectionChange) {
      onSelectionChange(next);
    } else {
      setInternalSelected(next);
    }
  };
  const selectedSet = useMemo(() => new Set(activeSelected), [activeSelected]);

  const breakerRef = useRef<CircuitBreaker | null>(null);
  const getBreaker = useCallback(() => {
    if (breakerRef.current == null) {
      breakerRef.current = new CircuitBreaker(3, 30_000);
    }
    return breakerRef.current;
  }, []);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const syncCircuitSnapshot = useCallback(() => {
    setCircuit(getBreaker().snapshot());
  }, [getBreaker]);

  const broadcastChange = useCallback(() => {
    try {
      channelRef.current?.postMessage({ type: "subscribers_changed", at: Date.now() });
    } catch {
      // BroadcastChannel unavailable in older environments
    }
  }, []);

  const fetchList = useCallback(
    async (opts?: { manual?: boolean; forceReset?: boolean }) => {
      const breaker = getBreaker();

      if (opts?.forceReset) {
        breaker.reset();
        syncCircuitSnapshot();
      }

      setSyncing(true);
      if (opts?.manual) setErrorMsg(null);

      try {
        const data = await breaker.run(async () => {
          const res = await fetchWithTimeout(
            "/api/gn/subscribers",
            { method: "GET", cache: "no-store" },
            CLIENT_TIMEOUT_MS,
          );
          const json = (await res.json()) as SubscribersApiResponse;
          if (!res.ok || !json.ok) {
            throw new Error(json.error || `HTTP ${res.status}`);
          }
          return json;
        });

        const nextList = data.subscribers ?? [];
        setConfigured(data.configured !== false);
        setSubscribers(nextList);
        setLastSyncedAt(data.syncedAt ?? new Date().toISOString());
        setErrorMsg(null);
        onCountChange?.(nextList.filter((s) => s.status === "active").length);
      } catch (error) {
        if (error instanceof CircuitOpenError) {
          setErrorMsg(error.message);
        } else {
          setErrorMsg(
            error instanceof Error ? error.message : "Could not load list.",
          );
        }
      } finally {
        syncCircuitSnapshot();
        setLoading(false);
        setSyncing(false);
      }
    },
    [getBreaker, onCountChange, syncCircuitSnapshot],
  );

  // Event-driven lifecycle: mount + online reconnect + BroadcastChannel (ZERO polling!)
  useEffect(() => {
    const initialTimer = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(STORAGE_LIST_UI_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as {
            filter?: ListFilter;
            search?: string;
          };
          if (
            parsed.filter === "active" ||
            parsed.filter === "unsubscribed" ||
            parsed.filter === "all"
          ) {
            setFilter(parsed.filter);
          }
          if (typeof parsed.search === "string") {
            setSearch(parsed.search);
          }
        }
      } catch {
        // Ignore malformed local storage
      }
      setListUiHydrated(true);
      void fetchList();
    }, 0);

    const onOnline = () => {
      void fetchList({ forceReset: true });
    };
    window.addEventListener("online", onOnline);

    if (typeof BroadcastChannel !== "undefined") {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      channelRef.current = ch;
      ch.onmessage = (event) => {
        if (event.data?.type === "subscribers_changed") {
          void fetchList();
        }
      };
    }

    return () => {
      window.clearTimeout(initialTimer);
      window.removeEventListener("online", onOnline);
      channelRef.current?.close();
      channelRef.current = null;
    };
  }, [fetchList, refreshSignal]);

  useEffect(() => {
    if (!listUiHydrated) return;
    window.localStorage.setItem(
      STORAGE_LIST_UI_KEY,
      JSON.stringify({ filter, search }),
    );
  }, [listUiHydrated, filter, search]);

  const counts = useMemo(() => {
    let active = 0;
    let unsubscribed = 0;
    for (const s of subscribers) {
      if (s.status === "unsubscribed") unsubscribed += 1;
      else active += 1;
    }
    return { all: subscribers.length, active, unsubscribed };
  }, [subscribers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subscribers.filter((item) => {
      if (filter === "active" && item.status !== "active") return false;
      if (filter === "unsubscribed" && item.status !== "unsubscribed") {
        return false;
      }
      if (!q) return true;
      return (
        item.email.toLowerCase().includes(q) ||
        (item.source || "").toLowerCase().includes(q)
      );
    });
  }, [subscribers, filter, search]);

  const requestAddEmail = (event?: React.FormEvent) => {
    event?.preventDefault();
    const cleaned = newEmail.trim().toLowerCase();
    if (!EMAIL_RE.test(cleaned)) {
      setAddFeedback({ tone: "error", text: "Enter a valid email address." });
      return;
    }
    setAddFeedback(null);
    setPendingAction({ type: "add", email: cleaned });
  };

  const executeAddEmail = async (cleaned: string) => {
    const breaker = getBreaker();
    setAdding(true);
    setAddFeedback(null);

    try {
      const result = await breaker.run(async () => {
        const res = await fetchWithTimeout(
          "/api/gn/subscribers",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: cleaned }),
          },
          CLIENT_TIMEOUT_MS,
        );
        const json = (await res.json()) as {
          ok: boolean;
          subscriber?: SubscriberItem;
          existed?: boolean;
          error?: string;
        };
        if (!res.ok || !json.ok || !json.subscriber) {
          throw new Error(json.error || `HTTP ${res.status}`);
        }
        return json;
      });

      const sub = result.subscriber!;
      setSubscribers((prev) => {
        const without = prev.filter((item) => item.key !== sub.key);
        const next = [sub, ...without];
        onCountChange?.(next.filter((s) => s.status === "active").length);
        return next;
      });
      setNewEmail("");
      setAddFeedback({
        tone: "ok",
        text: result.existed
          ? `${cleaned} reactivated.`
          : `${cleaned} added.`,
      });
      setErrorMsg(null);
      broadcastChange();
      window.setTimeout(() => setAddFeedback(null), 2600);
    } catch (error) {
      setAddFeedback({
        tone: "error",
        text: error instanceof Error ? error.message : "Could not add email.",
      });
    } finally {
      syncCircuitSnapshot();
      setAdding(false);
    }
  };

  const executeToggleStatus = async (
    item: SubscriberItem,
    nextStatus: SubscriberStatus,
  ) => {
    const breaker = getBreaker();
    setBusyKey(item.key);
    try {
      await breaker.run(async () => {
        const res = await fetchWithTimeout(
          "/api/gn/subscribers",
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ key: item.key, status: nextStatus }),
          },
          CLIENT_TIMEOUT_MS,
        );
        const json = (await res.json()) as { ok: boolean; error?: string };
        if (!res.ok || !json.ok) {
          throw new Error(json.error || `HTTP ${res.status}`);
        }
      });

      const now = new Date().toISOString();
      setSubscribers((prev) => {
        const next = prev.map((row) =>
          row.key === item.key
            ? {
                ...row,
                status: nextStatus,
                unsubscribedAt:
                  nextStatus === "unsubscribed" ? now : row.unsubscribedAt,
                resubscribedAt:
                  nextStatus === "active" ? now : row.resubscribedAt,
              }
            : row,
        );
        onCountChange?.(next.filter((s) => s.status === "active").length);
        return next;
      });
      setErrorMsg(null);
      broadcastChange();
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : "Could not update status.",
      );
    } finally {
      syncCircuitSnapshot();
      setBusyKey(null);
    }
  };

  const executeDelete = async (key: string) => {
    const breaker = getBreaker();
    setBusyKey(key);
    try {
      await breaker.run(async () => {
        const res = await fetchWithTimeout(
          `/api/gn/subscribers?key=${encodeURIComponent(key)}`,
          { method: "DELETE" },
          CLIENT_TIMEOUT_MS,
        );
        const json = (await res.json()) as { ok: boolean; error?: string };
        if (!res.ok || !json.ok) {
          throw new Error(json.error || `HTTP ${res.status}`);
        }
      });

      setSubscribers((prev) => {
        const next = prev.filter((row) => row.key !== key);
        onCountChange?.(next.filter((s) => s.status === "active").length);
        return next;
      });
      setErrorMsg(null);
      broadcastChange();
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : "Could not delete subscriber.",
      );
    } finally {
      syncCircuitSnapshot();
      setBusyKey(null);
    }
  };

  const handleCopyEmail = async (item: SubscriberItem) => {
    try {
      await navigator.clipboard.writeText(item.email);
      setCopiedKey(item.key);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      setCopiedKey(null);
    }
  };

  const formatSourceLabel = (source?: SubscriberItem["source"]) => {
    switch (source) {
      case "manual":
        return "Manual";
      case "resume":
        return "Resume";
      case "inquiry":
        return "Inquiry";
      case "recruiter":
        return "Recruiter";
      case "live_chat":
        return "Live Chat";
      case "talk":
        return "Talk";
      case "portfolio":
        return "Portfolio";
      default:
        return "Web";
    }
  };

  const handleSyncPortfolio = async () => {
    const breaker = getBreaker();
    setSyncingPortfolio(true);
    setAddFeedback(null);

    try {
      const result = await breaker.run(async () => {
        const res = await fetchWithTimeout(
          "/api/gn/subscribers/sync",
          { method: "POST" },
          12_000,
        );
        const json = (await res.json()) as {
          ok: boolean;
          discovered?: number;
          added?: number;
          skippedExisting?: number;
          skippedUnsubscribed?: number;
          error?: string;
        };
        if (!res.ok || !json.ok) {
          throw new Error(json.error || `HTTP ${res.status}`);
        }
        return json;
      });

      await fetchList();
      broadcastChange();
      setAddFeedback({
        tone: "ok",
        text: `Synced portfolio: ${result.added ?? 0} new added, ${result.skippedExisting ?? 0} already listed${
          (result.skippedUnsubscribed ?? 0) > 0
            ? `, ${result.skippedUnsubscribed} kept unsubscribed`
            : ""
        }.`,
      });
      window.setTimeout(() => setAddFeedback(null), 4000);
    } catch (error) {
      setAddFeedback({
        tone: "error",
        text:
          error instanceof Error ? error.message : "Portfolio sync failed.",
      });
    } finally {
      syncCircuitSnapshot();
      setSyncingPortfolio(false);
    }
  };

  const toggleSelectOne = (email: string) => {
    if (selectedSet.has(email)) {
      setSelected(activeSelected.filter((e) => e !== email));
    } else {
      setSelected([...activeSelected, email]);
    }
  };

  const visibleEmails = useMemo(
    () => filtered.map((item) => item.email),
    [filtered],
  );
  const allVisibleSelected =
    visibleEmails.length > 0 &&
    visibleEmails.every((email) => selectedSet.has(email));

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(visibleEmails);
      setSelected(activeSelected.filter((e) => !visibleSet.has(e)));
    } else {
      const merged = new Set([...activeSelected, ...visibleEmails]);
      setSelected([...merged]);
    }
  };

  const handleCopySelected = async () => {
    if (activeSelected.length === 0) return;
    try {
      await navigator.clipboard.writeText(activeSelected.join(", "));
      setAddFeedback({
        tone: "ok",
        text: `Copied ${activeSelected.length} selected email${activeSelected.length === 1 ? "" : "s"}.`,
      });
      window.setTimeout(() => setAddFeedback(null), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleExportCsv = () => {
    const rows = [
      "email,status,source,subscribedAt,unsubscribedAt",
      ...filtered.map(
        (s) =>
          `"${s.email}","${s.status}","${s.source ?? "web"}","${s.subscribedAt ?? ""}","${s.unsubscribedAt ?? ""}"`,
      ),
    ];
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `gn-subscribers-${filter}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const breakerTone =
    circuit.state === "open"
      ? "border-[var(--border-strong)] bg-[var(--warn-soft)] text-[var(--warn)]"
      : circuit.state === "half-open"
        ? "border-[var(--border-strong)] bg-[var(--surface-muted)] text-[var(--fg-muted)]"
        : "border-[var(--border)] bg-[var(--ok-soft)] text-[var(--ok)]";

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 p-4 sm:p-5 lg:px-7 lg:py-4">
      {/* Row 1: Manual Add Email + Sync / Circuit Status */}
      <form
        onSubmit={requestAddEmail}
        className="flex shrink-0 flex-col gap-2 md:flex-row md:items-center"
      >
        <div className="relative flex flex-1 items-center gap-2">
          <input
            type="email"
            value={newEmail}
            onChange={(event) => {
              setNewEmail(event.target.value);
              if (addFeedback) setAddFeedback(null);
            }}
            placeholder="Add email manually..."
            className="h-9 min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 text-xs text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:border-[var(--border-strong)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={adding || !newEmail.trim()}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 text-xs font-medium text-[var(--accent-fg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {adding ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            <span>Add</span>
          </button>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium ${breakerTone}`}
            title={
              circuit.state === "open"
                ? circuit.lastError || "Circuit open after consecutive failures"
                : "Event-driven sync (zero polling)"
            }
          >
            {circuit.state === "open" ? (
              <WifiOff className="h-3.5 w-3.5" />
            ) : (
              <Wifi className="h-3.5 w-3.5" />
            )}
            <span>
              {circuit.state === "open"
                ? "Circuit Open"
                : circuit.state === "half-open"
                  ? "Probing"
                  : "Event-Live"}
            </span>
          </span>

          <button
            type="button"
            onClick={() => setPendingAction({ type: "sync" })}
            disabled={syncingPortfolio || syncing}
            title="Import users from portfolio Contact, Recruiter, Live Chat & Talk services"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 text-xs font-medium text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] disabled:opacity-50"
          >
            {syncingPortfolio ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RotateCcw className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">Sync Portfolio</span>
          </button>

          <button
            type="button"
            onClick={() =>
              void fetchList({
                manual: true,
                forceReset: circuit.state !== "closed",
              })
            }
            disabled={syncing}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 text-xs font-medium text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
            />
            <span className="hidden sm:inline">
              {circuit.state === "open" ? "Retry" : "Refresh"}
            </span>
          </button>

          {filtered.length > 0 ? (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 text-xs font-medium text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">CSV</span>
            </button>
          ) : null}
        </div>
      </form>

      {/* Inline Feedback / Circuit Breaker Notice */}
      {addFeedback ? (
        <div
          className={`shrink-0 rounded-lg border px-3 py-1.5 text-[11px] ${
            addFeedback.tone === "ok"
              ? "border-[var(--border)] bg-[var(--ok-soft)] text-[var(--ok)]"
              : "border-[var(--border-strong)] bg-[var(--warn-soft)] text-[var(--warn)]"
          }`}
        >
          {addFeedback.text}
        </div>
      ) : null}

      {errorMsg ? (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--warn-soft)] px-3 py-2 text-[11px] text-[var(--warn)]">
          <span className="flex min-w-0 items-center gap-1.5">
            {circuit.state === "open" ? (
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            )}
            <span className="truncate">{errorMsg}</span>
          </span>
          <button
            type="button"
            onClick={() => void fetchList({ manual: true, forceReset: true })}
            className="shrink-0 rounded border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-2 py-0.5 text-[10px] font-medium text-[var(--fg)]"
          >
            Reset &amp; Retry
          </button>
        </div>
      ) : null}

      {!configured ? (
        <div className="shrink-0 rounded-lg border border-[var(--border-strong)] bg-[var(--warn-soft)] px-3 py-2 text-[11px] text-[var(--warn)]">
          FIREBASE_DATABASE_URL is not configured in environment variables.
        </div>
      ) : null}

      {/* Row 2: Filter Counts + Search */}
      <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
          {(
            [
              { id: "active", label: "Active", count: counts.active },
              {
                id: "unsubscribed",
                label: "Unsubscribed",
                count: counts.unsubscribed,
              },
              { id: "all", label: "All", count: counts.all },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
                }`}
              >
                <span>{tab.label}</span>
                <span className="tabular-nums opacity-75">{tab.count}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full shrink-0 sm:w-60">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--fg-subtle)]" />
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Filter emails..."
            className="h-8 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] pr-8 pl-8 text-xs text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:border-[var(--border-strong)] focus:outline-none"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-[var(--fg-subtle)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
            >
              <X className="h-3 w-3" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Batch Selection Bar (appears only when 1+ emails selected) */}
      {activeSelected.length > 0 ? (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--accent)] bg-[var(--surface-elevated)] px-3 py-2 text-xs">
          <span className="font-semibold tabular-nums text-[var(--fg)]">
            {activeSelected.length} selected
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelected([])}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
            >
              <X className="h-3 w-3" />
              <span>Clear</span>
            </button>
            <button
              type="button"
              onClick={() => void handleCopySelected()}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
            >
              <Copy className="h-3 w-3" />
              <span>Copy</span>
            </button>
            {onIssueSelected ? (
              <button
                type="button"
                onClick={() => onIssueSelected(activeSelected)}
                className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-3 py-1 text-[11px] font-medium text-[var(--accent-fg)] hover:opacity-90"
              >
                <Send className="h-3 w-3" />
                <span>Issue to Selected ({activeSelected.length})</span>
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Row 3: Scrollable Subscriber List */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]">
        <div className="hidden shrink-0 grid-cols-[24px_minmax(0,1.6fr)_120px_90px_90px_auto] items-center gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-[10px] font-medium uppercase tracking-wider text-[var(--fg-subtle)] md:grid">
          <input
            type="checkbox"
            checked={allVisibleSelected}
            onChange={toggleSelectAllVisible}
            disabled={visibleEmails.length === 0}
            aria-label="Select all visible subscribers"
            className="h-3.5 w-3.5 cursor-pointer accent-[var(--accent)]"
          />
          <span>Email</span>
          <span>Status</span>
          <span>Source</span>
          <span>Updated</span>
          <span className="text-right">Actions</span>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain divide-y divide-[var(--border)]">
          {loading ? (
            <div className="flex h-40 items-center justify-center gap-2 text-xs text-[var(--fg-subtle)]">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Loading subscribers...</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex h-40 flex-col items-center justify-center gap-1 px-4 text-center text-xs text-[var(--fg-subtle)]">
              <span>No subscribers in this view.</span>
              <span className="text-[11px] opacity-80">
                Add an email above to get started.
              </span>
            </div>
          ) : (
            filtered.map((item) => {
              const isBusy = busyKey === item.key;
              const isUnsub = item.status === "unsubscribed";
              const isChecked = selectedSet.has(item.email);
              const dateValue =
                item.unsubscribedAt && isUnsub
                  ? item.unsubscribedAt
                  : item.resubscribedAt || item.subscribedAt;

              return (
                <div
                  key={item.key}
                  className={`flex flex-col gap-2 px-3.5 py-2.5 transition-colors hover:bg-[var(--surface)]/70 md:grid md:grid-cols-[24px_minmax(0,1.6fr)_120px_90px_90px_auto] md:items-center md:gap-3 md:px-4 ${
                    isChecked ? "bg-[var(--surface)]/80" : ""
                  }`}
                >
                  <div className="hidden md:flex md:items-center">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleSelectOne(item.email)}
                      aria-label={`Select ${item.email}`}
                      className="h-3.5 w-3.5 cursor-pointer accent-[var(--accent)]"
                    />
                  </div>

                  <div className="flex min-w-0 items-center justify-between gap-2 md:block">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleSelectOne(item.email)}
                        aria-label={`Select ${item.email}`}
                        className="h-3.5 w-3.5 shrink-0 cursor-pointer accent-[var(--accent)] md:hidden"
                      />
                      <div className="min-w-0 break-all text-xs font-medium text-[var(--fg)] sm:truncate sm:break-normal">
                        {item.email}
                      </div>
                    </div>
                    <span
                      className={`inline-flex shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium md:hidden ${
                        isUnsub
                          ? "bg-[var(--surface-muted)] text-[var(--fg-subtle)]"
                          : "bg-[var(--ok-soft)] text-[var(--ok)]"
                      }`}
                    >
                      {isUnsub ? "Unsubscribed" : "Active"}
                    </span>
                  </div>

                  <div className="hidden md:block">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        isUnsub
                          ? "bg-[var(--surface-muted)] text-[var(--fg-subtle)]"
                          : "bg-[var(--ok-soft)] text-[var(--ok)]"
                      }`}
                    >
                      {isUnsub ? "Unsubscribed" : "Active"}
                    </span>
                  </div>

                  <div className="hidden text-[11px] text-[var(--fg-subtle)] md:block">
                    {formatSourceLabel(item.source)}
                  </div>

                  <div className="hidden text-[11px] tabular-nums text-[var(--fg-subtle)] md:block">
                    {formatShortDate(dateValue)}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-1.5 md:justify-end">
                    <span className="text-[10px] tabular-nums text-[var(--fg-subtle)] md:hidden">
                      {formatSourceLabel(item.source)} ·{" "}
                      {formatShortDate(dateValue)}
                    </span>

                    <div className="flex items-center gap-1">
                      {onSendTest ? (
                        <button
                          type="button"
                          onClick={() => onSendTest(item.email)}
                          title="Open in Issue Email as test recipient"
                          aria-label={`Send test to ${item.email}`}
                          className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-1.5 text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
                        >
                          <Send className="h-3 w-3" />
                        </button>
                      ) : null}

                      <button
                        type="button"
                        onClick={() => void handleCopyEmail(item)}
                        title="Copy email"
                        aria-label={`Copy ${item.email}`}
                        className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-1.5 text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
                      >
                        {copiedKey === item.key ? (
                          <Check className="h-3 w-3 text-[var(--ok)]" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          setPendingAction({
                            type: "toggle",
                            item,
                            nextStatus: isUnsub ? "active" : "unsubscribed",
                          })
                        }
                        title={
                          isUnsub ? "Resubscribe email" : "Unsubscribe"
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[10px] font-medium text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] disabled:opacity-50"
                      >
                        {isBusy ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : isUnsub ? (
                          <RotateCcw className="h-3 w-3" />
                        ) : (
                          <UserMinus className="h-3 w-3" />
                        )}
                        <span className="hidden sm:inline">
                          {isUnsub ? "Resubscribe" : "Unsub"}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setPendingAction({ type: "delete", item })}
                        title="Delete subscriber"
                        aria-label={`Delete ${item.email}`}
                        className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-1.5 text-[var(--fg-subtle)] transition-colors hover:border-[var(--border-strong)] hover:text-red-500 disabled:opacity-50"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-[10px] text-[var(--fg-subtle)]">
          <span className="truncate">
            Event-driven · 6s timeout · 3-fail breaker
          </span>
          <span className="shrink-0 tabular-nums">
            {lastSyncedAt
              ? new Date(lastSyncedAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "Idle"}
          </span>
        </div>
      </div>

      {/* Confirmation Modal for all DB-writing & destructive list operations */}
      <ConfirmModal
        open={pendingAction !== null}
        tone={
          pendingAction?.type === "delete"
            ? "danger"
            : pendingAction?.type === "toggle" &&
                pendingAction.nextStatus === "unsubscribed"
              ? "warn"
              : "default"
        }
        title={
          pendingAction?.type === "delete"
            ? "Delete subscriber permanently?"
            : pendingAction?.type === "sync"
              ? "Sync users from portfolio?"
              : pendingAction?.type === "add"
                ? "Add subscriber to list?"
                : pendingAction?.type === "toggle" &&
                    pendingAction.nextStatus === "unsubscribed"
                  ? "Unsubscribe this email?"
                  : "Resubscribe this email?"
        }
        description={
          pendingAction?.type === "delete"
            ? "This permanently removes the record from Firebase RTDB and cannot be undone."
            : pendingAction?.type === "sync"
              ? "Reads portfolio Firestore collections (Inquiry, Recruiter, Live Chat, Talk) and writes any new active subscribers to your list. Existing unsubscribed users stay unsubscribed."
              : pendingAction?.type === "add"
                ? "Writes this email as an active subscriber in Firebase RTDB (or reactivates it if already unsubscribed)."
                : pendingAction?.type === "toggle" &&
                    pendingAction.nextStatus === "unsubscribed"
                  ? "They will stop receiving future newsletters and will not be re-subscribed by portfolio syncs."
                  : "This email will be marked active again and included in future broadcasts."
        }
        detail={
          pendingAction?.type === "add"
            ? pendingAction.email
            : pendingAction?.type === "toggle" || pendingAction?.type === "delete"
              ? pendingAction.item.email
              : "Firestore -> RTDB /newsletter/subscribers"
        }
        confirmLabel={
          pendingAction?.type === "delete"
            ? "Delete Permanently"
            : pendingAction?.type === "sync"
              ? "Run Sync"
              : pendingAction?.type === "add"
                ? "Add Email"
                : pendingAction?.type === "toggle" &&
                    pendingAction.nextStatus === "unsubscribed"
                  ? "Unsubscribe"
                  : "Resubscribe"
        }
        onCancel={() => setPendingAction(null)}
        onConfirm={() => {
          const action = pendingAction;
          setPendingAction(null);
          if (!action) return;
          if (action.type === "add") {
            void executeAddEmail(action.email);
          } else if (action.type === "sync") {
            void handleSyncPortfolio();
          } else if (action.type === "toggle") {
            void executeToggleStatus(action.item, action.nextStatus);
          } else if (action.type === "delete") {
            void executeDelete(action.item.key);
          }
        }}
      />

      <GlassLoader
        open={loading || syncing || syncingPortfolio || adding || busyKey !== null}
        label={
          syncingPortfolio
            ? "Syncing portfolio..."
            : adding
              ? "Adding subscriber..."
              : busyKey !== null
                ? "Updating subscriber..."
                : "Loading list..."
        }
      />
    </div>
  );
}
