export type ServiceStatusState =
  | "operational"
  | "degraded"
  | "outage"
  | "maintenance";

export type IncidentImpact =
  | "none"
  | "minor"
  | "major"
  | "critical"
  | "maintenance";

export type IncidentLifecycleStatus =
  | "investigating"
  | "identified"
  | "monitoring"
  | "resolved"
  | "scheduled";

export interface ServiceComponent {
  id: string;
  name: string;
  description: string;
  status: ServiceStatusState;
  endpoint?: string;
  latencyMs?: number;
}

export interface ServiceGroup {
  id: string;
  name: string;
  description: string;
  status: ServiceStatusState;
  components: ServiceComponent[];
}

export interface IncidentUpdate {
  id: string;
  status: IncidentLifecycleStatus;
  message: string;
  timestamp: string;
}

export interface IncidentRecord {
  id: string;
  title: string;
  impact: IncidentImpact;
  status: IncidentLifecycleStatus;
  affectedComponents: string[];
  createdAt: string;
  resolvedAt?: string;
  updates: IncidentUpdate[];
}

export interface DayUptimeRecord {
  date: string;
  status: ServiceStatusState;
  uptimePct: number;
  incidentCount: number;
  incidentTitles: string[];
}

export interface SystemStatusDocument {
  id: "status_main";
  overallStatus: ServiceStatusState;
  overallLabel: string;
  groups: ServiceGroup[];
  incidents: IncidentRecord[];
  lastProbeAt?: string;
  lastProbeSummary?: string;
  updatedAt: string;
  version: number;
}

export interface QuotaGuardStats {
  cronJobsCount: number;
  pollingIntervalSec: number;
  isrRevalidateSec: number;
  cacheStrategy: string;
  edgeRequestsSavedPct: number;
  estimatedMonthlyInvocations: string;
}

export interface HealthProbeTargetResult {
  id: string;
  name: string;
  category: "database" | "api" | "external";
  ok: boolean;
  status: ServiceStatusState;
  latencyMs: number;
  detail: string;
}

export interface FullHealthProbeResult {
  probedAt: string;
  overallOk: boolean;
  targets: HealthProbeTargetResult[];
  updatedDoc?: SystemStatusDocument;
}
