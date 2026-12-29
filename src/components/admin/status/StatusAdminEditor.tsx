"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FaArrowUpRightFromSquare,
  FaBolt,
  FaCheck,
  FaFloppyDisk,
  FaHeartPulse,
  FaPlus,
  FaRotateRight,
  FaShieldHalved,
  FaTrash,
} from "react-icons/fa6";
import {
  createIncidentAction,
  deleteIncidentAction,
  runFullHealthProbeAction,
  updateIncidentStatusAction,
  updateStatusOverviewAction,
} from "@/lib/actions/status.actions";
import { broadcastClientCmsChange } from "@/lib/public-data/client-broadcast";
import {
  DEFAULT_STATUS_LABELS,
  HOBBY_QUOTA_GUARD_STATS,
  deriveOverallStatus,
} from "@/lib/status/seed-status";
import type {
  FullHealthProbeResult,
  IncidentImpact,
  IncidentLifecycleStatus,
  ServiceGroup,
  ServiceStatusState,
  SystemStatusDocument,
} from "@/types/status";

interface StatusAdminEditorProps {
  initialData: SystemStatusDocument;
}

function formatAdminUtcTimestamp(iso: string): string {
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

export const StatusAdminEditor: React.FC<StatusAdminEditorProps> = ({
  initialData,
}) => {
  const router = useRouter();
  const [, startTransition] = useTransition();

  const [doc, setDoc] = useState<SystemStatusDocument>(initialData);
  const [overallStatus, setOverallStatus] = useState<ServiceStatusState>(
    initialData.overallStatus
  );
  const [overallLabel, setOverallLabel] = useState<string>(
    initialData.overallLabel
  );
  const [groups, setGroups] = useState<ServiceGroup[]>(initialData.groups);

  const [isSaving, setIsSaving] = useState(false);
  const [isProbing, setIsProbing] = useState(false);
  const [probeResult, setProbeResult] = useState<FullHealthProbeResult | null>(
    null
  );
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Incident creation form state
  const [incTitle, setIncTitle] = useState("");
  const [incImpact, setIncImpact] = useState<IncidentImpact>("minor");
  const [incStatus, setIncStatus] =
    useState<IncidentLifecycleStatus>("investigating");
  const [incMessage, setIncMessage] = useState("");
  const [incAffected, setIncAffected] = useState<string[]>([]);
  const [isCreatingInc, setIsCreatingInc] = useState(false);

  const syncFromServerDoc = (nextDoc: SystemStatusDocument) => {
    setDoc(nextDoc);
    setOverallStatus(nextDoc.overallStatus);
    setOverallLabel(nextDoc.overallLabel);
    setGroups(nextDoc.groups);
    broadcastClientCmsChange("status");
    startTransition(() => {
      router.refresh();
    });
  };

  const handleComponentStatusChange = (
    groupId: string,
    componentId: string,
    nextState: ServiceStatusState
  ) => {
    const nextGroups = groups.map((g) => {
      if (g.id !== groupId) return g;
      return {
        ...g,
        components: g.components.map((c) =>
          c.id === componentId ? { ...c, status: nextState } : c
        ),
      };
    });
    setGroups(nextGroups);
    const derived = deriveOverallStatus(nextGroups);
    setOverallStatus(derived);
    setOverallLabel(DEFAULT_STATUS_LABELS[derived]);
  };

  const handleResetAllOperational = () => {
    const nextGroups = groups.map((g) => ({
      ...g,
      status: "operational" as const,
      components: g.components.map((c) => ({
        ...c,
        status: "operational" as const,
      })),
    }));
    setGroups(nextGroups);
    setOverallStatus("operational");
    setOverallLabel(DEFAULT_STATUS_LABELS.operational);
  };

  const handleSaveStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setFeedback(null);

    try {
      const res = await updateStatusOverviewAction({
        overallStatus,
        overallLabel,
        groups,
        expectedVersion: doc.version,
      });

      if (!res.success || !res.data) {
        setFeedback({
          type: "error",
          text: res.error || "Failed to save system status",
        });
        return;
      }

      syncFromServerDoc(res.data);
      setFeedback({
        type: "success",
        text: "System status published & cache revalidated across /status and footer.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleRunProbe = async () => {
    setIsProbing(true);
    setFeedback(null);
    try {
      const res = await runFullHealthProbeAction();
      if (!res.success || !res.data) {
        setFeedback({
          type: "error",
          text: res.error || "Health probe failed",
        });
        return;
      }
      setProbeResult(res.data);
      if (res.data.updatedDoc) {
        syncFromServerDoc(res.data.updatedDoc);
      }
      setFeedback({
        type: "success",
        text: `Full health probe completed (${res.data.targets.filter((t) => t.ok).length}/${res.data.targets.length} healthy).`,
      });
    } finally {
      setIsProbing(false);
    }
  };

  const handleCreateIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incTitle.trim() || !incMessage.trim()) return;
    setIsCreatingInc(true);
    setFeedback(null);

    try {
      const res = await createIncidentAction({
        title: incTitle,
        impact: incImpact,
        status: incStatus,
        affectedComponents: incAffected,
        message: incMessage,
        syncComponentStatuses: true,
      });
      if (!res.success || !res.data) {
        setFeedback({
          type: "error",
          text: res.error || "Failed to create incident",
        });
        return;
      }
      syncFromServerDoc(res.data);
      setIncTitle("");
      setIncMessage("");
      setIncAffected([]);
      setFeedback({ type: "success", text: "Incident published to /status." });
    } finally {
      setIsCreatingInc(false);
    }
  };

  const handleResolveIncident = async (incidentId: string) => {
    setFeedback(null);
    const res = await updateIncidentStatusAction({
      incidentId,
      status: "resolved",
      message: "Service restored and verified nominal.",
    });
    if (!res.success || !res.data) {
      setFeedback({ type: "error", text: res.error || "Failed to resolve incident" });
      return;
    }
    syncFromServerDoc(res.data);
    setFeedback({ type: "success", text: "Incident resolved and components restored." });
  };

  const handleDeleteIncident = async (incidentId: string) => {
    setFeedback(null);
    const res = await deleteIncidentAction(incidentId);
    if (!res.success || !res.data) {
      setFeedback({ type: "error", text: res.error || "Failed to delete incident" });
      return;
    }
    syncFromServerDoc(res.data);
    setFeedback({ type: "success", text: "Incident removed." });
  };

  return (
    <div className="space-y-6">
      {/* 1. Edge & Hobby Quota Guard Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="rounded-sm border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-2xs">
          <p className="font-admin-mono text-[10px] uppercase tracking-wider text-[#64748B]">
            Vercel Cron Jobs
          </p>
          <p className="mt-1 font-admin-mono text-lg font-bold text-[#059669]">
            {HOBBY_QUOTA_GUARD_STATS.cronJobsCount} (Hobby Safe)
          </p>
        </div>
        <div className="rounded-sm border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-2xs">
          <p className="font-admin-mono text-[10px] uppercase tracking-wider text-[#64748B]">
            ISR Revalidate TTL
          </p>
          <p className="mt-1 font-admin-mono text-lg font-bold text-[#0F172A]">
            {HOBBY_QUOTA_GUARD_STATS.isrRevalidateSec}s (24h)
          </p>
        </div>
        <div className="rounded-sm border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-2xs">
          <p className="font-admin-mono text-[10px] uppercase tracking-wider text-[#64748B]">
            Client Polling
          </p>
          <p className="mt-1 font-admin-mono text-lg font-bold text-[#059669]">
            0s (Push Sync)
          </p>
        </div>
        <div className="rounded-sm border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-2xs">
          <p className="font-admin-mono text-[10px] uppercase tracking-wider text-[#64748B]">
            Edge Requests Saved
          </p>
          <p className="mt-1 font-admin-mono text-lg font-bold text-[#7C3AED]">
            {HOBBY_QUOTA_GUARD_STATS.edgeRequestsSavedPct}%
          </p>
        </div>
        <div className="rounded-sm border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-2xs col-span-2 lg:col-span-1">
          <p className="font-admin-mono text-[10px] uppercase tracking-wider text-[#64748B]">
            Monthly Invocation Est.
          </p>
          <p className="mt-1 font-admin-mono text-sm font-bold text-[#0F172A]">
            {HOBBY_QUOTA_GUARD_STATS.estimatedMonthlyInvocations}
          </p>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`rounded-sm border px-4 py-3 text-xs font-admin-mono ${
            feedback.type === "success"
              ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]"
              : "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* 2. Authenticated Full Health Probe */}
      <div className="rounded-sm border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-admin-mono text-sm font-bold uppercase tracking-wider text-[#0F172A] flex items-center gap-2">
              <FaShieldHalved className="text-[#7C3AED]" />
              <span>Authenticated Full Health Probe</span>
            </h2>
            <p className="mt-1 text-xs text-[#64748B]">
              Probes Firestore, Upstash Redis (getDbInfo), RTDB, and external ecosystem endpoints on demand.
              {doc.lastProbeAt && ` Last run: ${formatAdminUtcTimestamp(doc.lastProbeAt)} (${doc.lastProbeSummary || ""})`}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/status"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-admin-mono font-semibold text-[#334155] hover:bg-[#F1F5F9]"
            >
              <span>View /status</span>
              <FaArrowUpRightFromSquare className="h-3 w-3" />
            </Link>

            <button
              type="button"
              onClick={handleRunProbe}
              disabled={isProbing}
              className="inline-flex items-center gap-2 rounded-sm bg-[#0F172A] px-4 py-2 text-xs font-admin-mono font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60 cursor-pointer"
            >
              <FaRotateRight className={`h-3.5 w-3.5 ${isProbing ? "animate-spin" : ""}`} />
              <span>{isProbing ? "Running Probe..." : "Run Full Health Probe"}</span>
            </button>
          </div>
        </div>

        {probeResult && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
            {probeResult.targets.map((target) => (
              <div
                key={target.id}
                className="rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] p-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-admin-mono text-xs font-semibold text-[#0F172A] truncate">
                    {target.name}
                  </p>
                  <p className="font-admin-mono text-[11px] text-[#64748B] truncate">
                    {target.detail}
                  </p>
                </div>
                <div className="text-right shrink-0 font-admin-mono">
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      target.ok
                        ? "bg-[#DCFCE7] text-[#166534]"
                        : "bg-[#FEE2E2] text-[#991B1B]"
                    }`}
                  >
                    {target.ok ? "OK" : target.status}
                  </span>
                  <p className="mt-0.5 text-[11px] text-[#64748B]">{target.latencyMs}ms</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. Status Overrides Form */}
      <form
        onSubmit={handleSaveStatus}
        className="rounded-sm border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-2xs space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1F5F9] pb-4">
          <div>
            <h2 className="font-admin-mono text-sm font-bold uppercase tracking-wider text-[#0F172A] flex items-center gap-2">
              <FaHeartPulse className="text-[#7C3AED]" />
              <span>Service Components &amp; Footer Status</span>
            </h2>
            <p className="mt-1 text-xs text-[#64748B]">
              Updates both /status and the live footer status indicator via push-only revalidation.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetAllOperational}
            className="inline-flex items-center gap-1.5 rounded-sm border border-[#D1FAE5] bg-[#ECFDF5] px-3 py-1.5 text-xs font-admin-mono font-semibold text-[#065F46] hover:bg-[#D1FAE5] cursor-pointer"
          >
            <FaBolt className="h-3 w-3" />
            <span>Mark All Operational</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block font-admin-mono text-xs font-semibold uppercase text-[#475569] mb-1.5">
              Overall Status Tone
            </label>
            <select
              value={overallStatus}
              onChange={(e) => {
                const next = e.target.value as ServiceStatusState;
                setOverallStatus(next);
                setOverallLabel(DEFAULT_STATUS_LABELS[next]);
              }}
              className="w-full rounded-sm border border-[#CBD5E1] bg-[#FFFFFF] px-3 py-2 text-xs font-admin-mono text-[#0F172A]"
            >
              <option value="operational">Operational (Green)</option>
              <option value="degraded">Degraded Performance (Amber)</option>
              <option value="outage">Service Outage (Red)</option>
              <option value="maintenance">Scheduled Maintenance (Sky)</option>
            </select>
          </div>

          <div>
            <label className="block font-admin-mono text-xs font-semibold uppercase text-[#475569] mb-1.5">
              Footer &amp; Banner Status Label
            </label>
            <input
              type="text"
              value={overallLabel}
              onChange={(e) => setOverallLabel(e.target.value)}
              maxLength={120}
              className="w-full rounded-sm border border-[#CBD5E1] bg-[#FFFFFF] px-3 py-2 text-xs font-admin-mono text-[#0F172A]"
              placeholder="All systems normal"
            />
          </div>
        </div>

        <div className="space-y-4">
          {groups.map((group) => (
            <div
              key={group.id}
              className="rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3"
            >
              <h3 className="font-admin-mono text-xs font-bold uppercase tracking-wider text-[#334155]">
                {group.name}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {group.components.map((comp) => (
                  <div
                    key={comp.id}
                    className="flex items-center justify-between gap-3 rounded-sm border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="font-admin-mono text-xs font-semibold text-[#0F172A] truncate">
                        {comp.name}
                      </p>
                      <p className="text-[11px] text-[#64748B] truncate">
                        {comp.endpoint || comp.id}
                      </p>
                    </div>
                    <select
                      value={comp.status}
                      onChange={(e) =>
                        handleComponentStatusChange(
                          group.id,
                          comp.id,
                          e.target.value as ServiceStatusState
                        )
                      }
                      className="rounded-sm border border-[#CBD5E1] bg-[#FFFFFF] px-2 py-1 text-xs font-admin-mono text-[#0F172A]"
                    >
                      <option value="operational">Operational</option>
                      <option value="degraded">Degraded</option>
                      <option value="outage">Outage</option>
                      <option value="maintenance">Maintenance</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-sm bg-[#7C3AED] px-5 py-2.5 text-xs font-admin-mono font-semibold text-white hover:bg-[#6D28D9] disabled:opacity-60 cursor-pointer"
          >
            <FaFloppyDisk className="h-3.5 w-3.5" />
            <span>{isSaving ? "Publishing..." : "Save & Publish Status"}</span>
          </button>
        </div>
      </form>

      {/* 4. Incident Manager */}
      <div className="rounded-sm border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-2xs space-y-5">
        <div>
          <h2 className="font-admin-mono text-sm font-bold uppercase tracking-wider text-[#0F172A]">
            Incident &amp; Maintenance Timeline Manager
          </h2>
          <p className="mt-1 text-xs text-[#64748B]">
            Logged incidents automatically update the 90-day uptime bars on /status.
          </p>
        </div>

        <form onSubmit={handleCreateIncident} className="grid grid-cols-1 md:grid-cols-3 gap-3 border-b border-[#F1F5F9] pb-5">
          <input
            type="text"
            value={incTitle}
            onChange={(e) => setIncTitle(e.target.value)}
            placeholder="Incident title (e.g. GPHost CDN Latency)"
            required
            className="md:col-span-2 rounded-sm border border-[#CBD5E1] px-3 py-2 text-xs font-admin-mono"
          />
          <div className="flex gap-2">
            <select
              value={incImpact}
              onChange={(e) => setIncImpact(e.target.value as IncidentImpact)}
              className="flex-1 rounded-sm border border-[#CBD5E1] px-2 py-2 text-xs font-admin-mono"
            >
              <option value="minor">Minor</option>
              <option value="major">Major</option>
              <option value="critical">Critical</option>
              <option value="maintenance">Maintenance</option>
            </select>
            <select
              value={incStatus}
              onChange={(e) => setIncStatus(e.target.value as IncidentLifecycleStatus)}
              className="flex-1 rounded-sm border border-[#CBD5E1] px-2 py-2 text-xs font-admin-mono"
            >
              <option value="investigating">Investigating</option>
              <option value="identified">Identified</option>
              <option value="monitoring">Monitoring</option>
              <option value="scheduled">Scheduled</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>

          <div className="md:col-span-3 flex flex-wrap gap-1.5">
            {groups.flatMap((g) => g.components).map((comp) => {
              const selected = incAffected.includes(comp.id);
              return (
                <button
                  key={comp.id}
                  type="button"
                  onClick={() =>
                    setIncAffected((prev) =>
                      selected ? prev.filter((id) => id !== comp.id) : [...prev, comp.id]
                    )
                  }
                  className={`rounded-sm border px-2 py-1 text-[11px] font-admin-mono cursor-pointer ${
                    selected
                      ? "border-[#7C3AED] bg-[#F5F3FF] text-[#6D28D9] font-semibold"
                      : "border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]"
                  }`}
                >
                  {comp.name}
                </button>
              );
            })}
          </div>

          <textarea
            value={incMessage}
            onChange={(e) => setIncMessage(e.target.value)}
            placeholder="Initial status update message..."
            required
            rows={2}
            className="md:col-span-2 rounded-sm border border-[#CBD5E1] px-3 py-2 text-xs font-admin-mono"
          />

          <button
            type="submit"
            disabled={isCreatingInc}
            className="inline-flex items-center justify-center gap-2 rounded-sm bg-[#0F172A] px-4 py-2 text-xs font-admin-mono font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60 cursor-pointer"
          >
            <FaPlus className="h-3 w-3" />
            <span>{isCreatingInc ? "Publishing..." : "Log Incident"}</span>
          </button>
        </form>

        {doc.incidents.length === 0 ? (
          <p className="text-xs font-admin-mono text-[#64748B]">
            No incidents logged. All 90-day uptime bars are currently 100.00% operational.
          </p>
        ) : (
          <div className="space-y-3">
            {doc.incidents.map((inc) => (
              <div
                key={inc.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] p-3.5"
              >
                <div>
                  <p className="font-admin-mono text-xs font-bold text-[#0F172A]">
                    {inc.title}{" "}
                    <span className="ml-2 rounded bg-white px-1.5 py-0.5 text-[10px] uppercase border border-[#E2E8F0]">
                      {inc.impact} · {inc.status}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11px] font-admin-mono text-[#64748B]">
                    {formatAdminUtcTimestamp(inc.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {inc.status !== "resolved" && (
                    <button
                      type="button"
                      onClick={() => handleResolveIncident(inc.id)}
                      className="inline-flex items-center gap-1 rounded-sm border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-admin-mono font-semibold text-[#065F46] cursor-pointer"
                    >
                      <FaCheck className="h-3 w-3" />
                      <span>Resolve</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteIncident(inc.id)}
                    className="inline-flex items-center gap-1 rounded-sm border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-[11px] font-admin-mono font-semibold text-[#991B1B] cursor-pointer"
                  >
                    <FaTrash className="h-3 w-3" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
