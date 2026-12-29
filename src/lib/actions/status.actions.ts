"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { assertSuperadminSession } from "@/lib/admin/session";
import { statusRepository } from "@/lib/dal/repositories/cms/status.repository";
import { emitCmsChangeSignal } from "@/lib/dal/repositories/live-sync.service";
import { redisDataSource } from "@/lib/dal/datasource/redis";
import { rtdbDataSource } from "@/lib/dal/datasource/rtdb";
import { fetchWithTimeout } from "@/lib/api/fetcher";
import {
  DEFAULT_STATUS_LABELS,
  SEED_STATUS_DATA,
  deriveGroupStatus,
  deriveOverallStatus,
} from "@/lib/status/seed-status";
import type {
  FullHealthProbeResult,
  HealthProbeTargetResult,
  IncidentImpact,
  IncidentLifecycleStatus,
  IncidentRecord,
  ServiceStatusState,
  SystemStatusDocument,
} from "@/types/status";
import type { ActionResult } from "./cms.actions";

const ServiceStatusStateSchema = z.enum([
  "operational",
  "degraded",
  "outage",
  "maintenance",
]);

const ServiceComponentSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(120),
  description: z.string().min(1).max(300),
  status: ServiceStatusStateSchema,
  endpoint: z.string().max(240).optional(),
  latencyMs: z.number().nonnegative().optional(),
});

const ServiceGroupSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(120),
  description: z.string().min(1).max(300),
  status: ServiceStatusStateSchema,
  components: z.array(ServiceComponentSchema).min(1),
});

const StatusOverviewUpdateSchema = z.object({
  overallStatus: ServiceStatusStateSchema,
  overallLabel: z.string().min(1).max(120),
  groups: z.array(ServiceGroupSchema).min(1),
  expectedVersion: z.number().int().optional(),
});

const CreateIncidentSchema = z.object({
  title: z.string().min(3).max(160),
  impact: z.enum(["none", "minor", "major", "critical", "maintenance"]),
  status: z.enum(["investigating", "identified", "monitoring", "resolved", "scheduled"]),
  affectedComponents: z.array(z.string().min(1)).default([]),
  message: z.string().min(3).max(800),
  syncComponentStatuses: z.boolean().default(true),
});

const UpdateIncidentSchema = z.object({
  incidentId: z.string().min(1),
  status: z.enum(["investigating", "identified", "monitoring", "resolved", "scheduled"]),
  message: z.string().min(3).max(800),
});

function revalidateStatusCaches() {
  revalidateTag("portfolio-status", { expire: 0 });
  revalidateTag("portfolio-cms", { expire: 0 });
  revalidatePath("/status");
  revalidatePath("/");
  revalidatePath("/admin/status");
}

function impactToComponentStatus(impact: IncidentImpact): ServiceStatusState {
  switch (impact) {
    case "critical":
    case "major":
      return "outage";
    case "minor":
      return "degraded";
    case "maintenance":
      return "maintenance";
    case "none":
    default:
      return "operational";
  }
}

export async function updateStatusOverviewAction(
  formData: unknown
): Promise<ActionResult<SystemStatusDocument>> {
  try {
    await assertSuperadminSession();
    const validated = StatusOverviewUpdateSchema.parse(formData);

    const normalizedGroups = validated.groups.map((group) => ({
      ...group,
      status: deriveGroupStatus(group.components),
    }));

    const result = await statusRepository.updateStatusDocument({
      overallStatus: validated.overallStatus,
      overallLabel: validated.overallLabel.trim(),
      groups: normalizedGroups,
      expectedVersion: validated.expectedVersion,
    });

    if (!result.success || !result.data) {
      throw new Error(result.error || "Failed to update system status");
    }

    revalidateStatusCaches();
    await emitCmsChangeSignal("status", result.data.version);
    return { success: true, data: result.data };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Error updating system status",
    };
  }
}

export async function createIncidentAction(
  formData: unknown
): Promise<ActionResult<SystemStatusDocument>> {
  try {
    await assertSuperadminSession();
    const validated = CreateIncidentSchema.parse(formData);
    const current = (await statusRepository.getStatusDocument()).data || SEED_STATUS_DATA;
    const now = new Date().toISOString();
    const incidentId = `inc_${Date.now()}`;

    const newIncident: IncidentRecord = {
      id: incidentId,
      title: validated.title.trim(),
      impact: validated.impact,
      status: validated.status,
      affectedComponents: validated.affectedComponents,
      createdAt: now,
      resolvedAt: validated.status === "resolved" ? now : undefined,
      updates: [
        {
          id: `upd_${Date.now()}`,
          status: validated.status,
          message: validated.message.trim(),
          timestamp: now,
        },
      ],
    };

    let nextGroups = current.groups;
    let nextOverallStatus = current.overallStatus;
    let nextOverallLabel = current.overallLabel;

    if (
      validated.syncComponentStatuses &&
      validated.status !== "resolved" &&
      validated.affectedComponents.length > 0
    ) {
      const targetState = impactToComponentStatus(validated.impact);
      nextGroups = current.groups.map((group) => {
        const updatedComponents = group.components.map((comp) =>
          validated.affectedComponents.includes(comp.id)
            ? { ...comp, status: targetState }
            : comp
        );
        return {
          ...group,
          components: updatedComponents,
          status: deriveGroupStatus(updatedComponents),
        };
      });
      nextOverallStatus = deriveOverallStatus(nextGroups);
      nextOverallLabel = DEFAULT_STATUS_LABELS[nextOverallStatus];
    }

    const result = await statusRepository.updateStatusDocument({
      overallStatus: nextOverallStatus,
      overallLabel: nextOverallLabel,
      groups: nextGroups,
      incidents: [newIncident, ...current.incidents],
      expectedVersion: current.version,
    });

    if (!result.success || !result.data) {
      throw new Error(result.error || "Failed to create incident");
    }

    revalidateStatusCaches();
    await emitCmsChangeSignal("status", result.data.version);
    return { success: true, data: result.data };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Error creating incident",
    };
  }
}

export async function updateIncidentStatusAction(
  formData: unknown
): Promise<ActionResult<SystemStatusDocument>> {
  try {
    await assertSuperadminSession();
    const validated = UpdateIncidentSchema.parse(formData);
    const current = (await statusRepository.getStatusDocument()).data || SEED_STATUS_DATA;
    const now = new Date().toISOString();

    const targetIncident = current.incidents.find((inc) => inc.id === validated.incidentId);
    if (!targetIncident) {
      throw new Error("Incident not found");
    }

    const nextIncidents: IncidentRecord[] = current.incidents.map((inc) => {
      if (inc.id !== validated.incidentId) return inc;
      return {
        ...inc,
        status: validated.status as IncidentLifecycleStatus,
        resolvedAt: validated.status === "resolved" ? now : undefined,
        updates: [
          {
            id: `upd_${Date.now()}`,
            status: validated.status as IncidentLifecycleStatus,
            message: validated.message.trim(),
            timestamp: now,
          },
          ...inc.updates,
        ],
      };
    });

    let nextGroups = current.groups;
    let nextOverallStatus = current.overallStatus;
    let nextOverallLabel = current.overallLabel;

    if (validated.status === "resolved") {
      const stillAffected = new Set<string>();
      for (const inc of nextIncidents) {
        if (inc.status !== "resolved") {
          for (const cid of inc.affectedComponents) {
            stillAffected.add(cid);
          }
        }
      }

      nextGroups = current.groups.map((group) => {
        const updatedComponents = group.components.map((comp) =>
          targetIncident.affectedComponents.includes(comp.id) && !stillAffected.has(comp.id)
            ? { ...comp, status: "operational" as const }
            : comp
        );
        return {
          ...group,
          components: updatedComponents,
          status: deriveGroupStatus(updatedComponents),
        };
      });
      nextOverallStatus = deriveOverallStatus(nextGroups);
      nextOverallLabel = DEFAULT_STATUS_LABELS[nextOverallStatus];
    }

    const result = await statusRepository.updateStatusDocument({
      overallStatus: nextOverallStatus,
      overallLabel: nextOverallLabel,
      groups: nextGroups,
      incidents: nextIncidents,
      expectedVersion: current.version,
    });

    if (!result.success || !result.data) {
      throw new Error(result.error || "Failed to update incident");
    }

    revalidateStatusCaches();
    await emitCmsChangeSignal("status", result.data.version);
    return { success: true, data: result.data };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Error updating incident",
    };
  }
}

export async function deleteIncidentAction(
  incidentId: string
): Promise<ActionResult<SystemStatusDocument>> {
  try {
    await assertSuperadminSession();
    const current = (await statusRepository.getStatusDocument()).data || SEED_STATUS_DATA;
    const deletedIncident = current.incidents.find((inc) => inc.id === incidentId);
    const nextIncidents = current.incidents.filter((inc) => inc.id !== incidentId);

    let nextGroups = current.groups;
    let nextOverallStatus = current.overallStatus;
    let nextOverallLabel = current.overallLabel;

    if (
      deletedIncident &&
      deletedIncident.status !== "resolved" &&
      deletedIncident.affectedComponents.length > 0
    ) {
      const stillAffected = new Set<string>();
      for (const inc of nextIncidents) {
        if (inc.status !== "resolved") {
          for (const cid of inc.affectedComponents) {
            stillAffected.add(cid);
          }
        }
      }

      nextGroups = current.groups.map((group) => {
        const updatedComponents = group.components.map((comp) =>
          deletedIncident.affectedComponents.includes(comp.id) && !stillAffected.has(comp.id)
            ? { ...comp, status: "operational" as const }
            : comp
        );
        return {
          ...group,
          components: updatedComponents,
          status: deriveGroupStatus(updatedComponents),
        };
      });
      nextOverallStatus = deriveOverallStatus(nextGroups);
      nextOverallLabel = DEFAULT_STATUS_LABELS[nextOverallStatus];
    }

    const result = await statusRepository.updateStatusDocument({
      overallStatus: nextOverallStatus,
      overallLabel: nextOverallLabel,
      groups: nextGroups,
      incidents: nextIncidents,
      expectedVersion: current.version,
    });

    if (!result.success || !result.data) {
      throw new Error(result.error || "Failed to delete incident");
    }

    revalidateStatusCaches();
    await emitCmsChangeSignal("status", result.data.version);
    return { success: true, data: result.data };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Error deleting incident",
    };
  }
}

async function probeExternalUrl(
  id: string,
  name: string,
  url: string
): Promise<HealthProbeTargetResult> {
  const start = Date.now();
  try {
    let res = await fetchWithTimeout(url, { method: "HEAD", cache: "no-store" }, 2500);
    if (res.status === 405) {
      res = await fetchWithTimeout(url, { method: "GET", cache: "no-store" }, 2500);
    }
    const latencyMs = Date.now() - start;
    const ok = res.status >= 200 && res.status < 400;
    return {
      id,
      name,
      category: "external",
      ok,
      status: ok ? "operational" : res.status >= 500 ? "outage" : "degraded",
      latencyMs,
      detail: `HTTP ${res.status}`,
    };
  } catch (err: unknown) {
    return {
      id,
      name,
      category: "external",
      ok: false,
      status: "degraded",
      latencyMs: Date.now() - start,
      detail: err instanceof Error ? err.message : "Probe timeout",
    };
  }
}

/**
 * Authenticated-only full infrastructure health probe.
 * Never scheduled on a Vercel Cron; runs strictly on explicit Admin trigger.
 */
export async function runFullHealthProbeAction(): Promise<ActionResult<FullHealthProbeResult>> {
  try {
    await assertSuperadminSession();

    const targets: HealthProbeTargetResult[] = [];

    // 1. Firestore probe
    const fsStart = Date.now();
    try {
      const fsRes = await statusRepository.getStatusDocument();
      targets.push({
        id: "firebase-firestore",
        name: "Firebase Firestore",
        category: "database",
        ok: fsRes.success,
        status: fsRes.success ? "operational" : "degraded",
        latencyMs: Date.now() - fsStart,
        detail: fsRes.success ? "Document read OK" : fsRes.error || "Read failed",
      });
    } catch (err: unknown) {
      targets.push({
        id: "firebase-firestore",
        name: "Firebase Firestore",
        category: "database",
        ok: false,
        status: "outage",
        latencyMs: Date.now() - fsStart,
        detail: err instanceof Error ? err.message : "Firestore error",
      });
    }

    // 2. Upstash Redis probe
    const redisStart = Date.now();
    const redisInfo = await redisDataSource.getDbInfo();
    targets.push({
      id: "upstash-redis",
      name: "Upstash Redis",
      category: "database",
      ok: redisInfo.connected || !redisInfo.urlConfigured,
      status: redisInfo.connected
        ? "operational"
        : !redisInfo.urlConfigured
          ? "operational"
          : "degraded",
      latencyMs: Date.now() - redisStart,
      detail: redisInfo.connected
        ? `Connected (${redisInfo.dbsize} keys)`
        : !redisInfo.urlConfigured
          ? "Local fallback (unconfigured)"
          : redisInfo.error || "Disconnected",
    });

    // 3. Firebase RTDB probe
    const rtdbStart = Date.now();
    try {
      const rtdbVal = await rtdbDataSource.getValue("public_signals/cms_sync");
      targets.push({
        id: "firebase-rtdb",
        name: "Firebase RTDB Sync Bus",
        category: "database",
        ok: true,
        status: "operational",
        latencyMs: Date.now() - rtdbStart,
        detail: rtdbVal ? "Signal node active" : "Standby (ready)",
      });
    } catch (err: unknown) {
      targets.push({
        id: "firebase-rtdb",
        name: "Firebase RTDB Sync Bus",
        category: "database",
        ok: false,
        status: "degraded",
        latencyMs: Date.now() - rtdbStart,
        detail: err instanceof Error ? err.message : "RTDB probe failed",
      });
    }

    // 4. External ecosystem URLs in parallel
    const externalProbes = await Promise.all([
      probeExternalUrl("resume-portal", "Verified Resume Portal", "https://resume.services.gauravpatil.site"),
      probeExternalUrl("recruiter-portal", "Recruiter Portal", "https://contact.services.gauravpatil.site"),
      probeExternalUrl("gpops-hub", "GPOPS Hub", "https://gpops.eu.cc"),
      probeExternalUrl("gphost-cdn", "GPHost Binary CDN", "https://gphost.eu.cc"),
    ]);

    targets.push(...externalProbes);

    const probedAt = new Date().toISOString();
    const healthyCount = targets.filter((t) => t.ok).length;
    const summary = `${healthyCount}/${targets.length} targets healthy`;

    // Persist probe metadata without altering manual status overrides
    let updatedDoc: SystemStatusDocument | undefined;
    try {
      const updateRes = await statusRepository.updateStatusDocument({
        lastProbeAt: probedAt,
        lastProbeSummary: summary,
      });
      if (updateRes.success && updateRes.data) {
        updatedDoc = updateRes.data;
      }
      revalidateStatusCaches();
    } catch {
      // Non-fatal if Firestore is in local-only fallback
    }

    return {
      success: true,
      data: {
        probedAt,
        overallOk: healthyCount === targets.length,
        targets,
        updatedDoc,
      },
    };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Health probe failed",
    };
  }
}
