import type {
  DayUptimeRecord,
  IncidentImpact,
  QuotaGuardStats,
  ServiceComponent,
  ServiceGroup,
  ServiceStatusState,
  SystemStatusDocument,
  IncidentRecord,
} from "@/types/status";

export const DEFAULT_STATUS_LABELS: Record<ServiceStatusState, string> = {
  operational: "All systems normal",
  degraded: "Partial system degradation",
  outage: "Service disruption",
  maintenance: "Scheduled maintenance",
};

export const HOBBY_QUOTA_GUARD_STATS: QuotaGuardStats = {
  cronJobsCount: 0,
  pollingIntervalSec: 0,
  isrRevalidateSec: 86400,
  cacheStrategy: "24h ISR + Push Tag Invalidation",
  edgeRequestsSavedPct: 99.4,
  estimatedMonthlyInvocations: "< 1% of Hobby 1M/mo",
};

export const SEED_STATUS_DATA: SystemStatusDocument = {
  id: "status_main",
  overallStatus: "operational",
  overallLabel: "All systems normal",
  groups: [
    {
      id: "core-web",
      name: "Core Web & Portals",
      description: "Primary portfolio edge delivery, candidate verification, chat, and recruiter gateways.",
      status: "operational",
      components: [
        {
          id: "portfolio-web",
          name: "Portfolio Website",
          description: "Next.js App Router edge SSR/ISR and static asset delivery (gauravpatil.site)",
          status: "operational",
          endpoint: "https://gauravpatil.site",
        },
        {
          id: "resume-portal",
          name: "Verified Resume Portal",
          description: "Candidate verification gateway and PDF generation service",
          status: "operational",
          endpoint: "https://resume.services.gauravpatil.site",
        },
        {
          id: "recruiter-portal",
          name: "Recruiter Portal",
          description: "Direct recruiter scheduling, access token gate, and inquiry intake",
          status: "operational",
          endpoint: "https://contact.services.gauravpatil.site",
        },
        {
          id: "live-chat-assistant",
          name: "Live Chat Assistant",
          description: "Interactive portfolio assistant and real-time recruiter chat gateway",
          status: "operational",
          endpoint: "/chat",
        },
        {
          id: "blog-docs",
          name: "Engineering Blog & Docs",
          description: "Technical articles, llms.txt endpoints, and sitemap indexing",
          status: "operational",
          endpoint: "/blog",
        },
      ],
    },
    {
      id: "ecosystem-apps",
      name: "Ecosystem & Desktop Suite",
      description: "GPOPS Hub, GPHost CDN, and individual Windows/Android applications.",
      status: "operational",
      components: [
        {
          id: "gpops-hub",
          name: "GPOPS Hub",
          description: "Central PC apps storefront, release registry, and download telemetry",
          status: "operational",
          endpoint: "https://gpops.eu.cc",
        },
        {
          id: "gphost-cdn",
          name: "GPHost Binary CDN",
          description: "Immutable base installers and AES-256-GCM signed .bin OTA feeds",
          status: "operational",
          endpoint: "https://gphost.eu.cc",
        },
        {
          id: "app-downex",
          name: "Downex",
          description: "Multi-connection Windows download manager (Rust & Tauri) with silent OTA",
          status: "operational",
          endpoint: "https://gpops.eu.cc/apps",
        },
        {
          id: "app-send2me",
          name: "Send2Me",
          description: "Direct P2P file transfer and live folder sync across devices",
          status: "operational",
          endpoint: "https://gpops.eu.cc/apps",
        },
        {
          id: "app-cp",
          name: "CP",
          description: "Lightweight native Windows clipboard & productivity engine",
          status: "operational",
          endpoint: "https://gpops.eu.cc/apps",
        },
        {
          id: "app-ble",
          name: "BLE",
          description: "Hardware battery controller & charge limiter in Windows system tray",
          status: "operational",
          endpoint: "https://gpops.eu.cc/apps",
        },
        {
          id: "app-scheduleme",
          name: "ScheduleMe",
          description: "Smart Windows scheduler and automated power companion",
          status: "operational",
          endpoint: "https://gpops.eu.cc/apps",
        },
        {
          id: "app-gpn",
          name: "GPN (Desktop & Android)",
          description: "Gaurav Personal Notes across Windows, Android, and Web",
          status: "operational",
          endpoint: "https://gpops.eu.cc/apps",
        },
        {
          id: "app-sc",
          name: "SC",
          description: "Ultra-lightweight pure Rust & Win32 RAM screen capture utility",
          status: "operational",
          endpoint: "https://gpops.eu.cc/apps",
        },
        {
          id: "app-gsi",
          name: "GSI",
          description: "Windows 11 taskbar live network speed & daily data usage indicator",
          status: "operational",
          endpoint: "https://gpops.eu.cc/apps",
        },
      ],
    },
    {
      id: "backend-infra",
      name: "Backend, Auth & Messaging",
      description: "Cloud persistence, distributed rate limiting, bot mitigation, and notifications.",
      status: "operational",
      components: [
        {
          id: "firebase-firestore",
          name: "Firebase Firestore & RTDB",
          description: "CMS document store and zero-polling realtime invalidation bus",
          status: "operational",
        },
        {
          id: "upstash-redis",
          name: "Upstash Redis Rate Limiter",
          description: "Distributed edge rate limiting and replay protection",
          status: "operational",
        },
        {
          id: "cloudflare-turnstile",
          name: "Cloudflare Turnstile & Firewall",
          description: "Human verification challenges and circuit-breaker fallback gateway",
          status: "operational",
        },
        {
          id: "mail-smtp",
          name: "Transactional Email (Brevo / Resend)",
          description: "Contact inquiry relay, OTP delivery, and recruiter receipts",
          status: "operational",
        },
        {
          id: "whatsapp-webhook",
          name: "WhatsApp Cloud Webhook",
          description: "Automated recruiter lead alerts and instant reply relay",
          status: "operational",
        },
      ],
    },
  ],
  incidents: [],
  updatedAt: "2026-01-01T00:00:00.000Z",
  version: 1,
};

const STATUS_SEVERITY: Record<ServiceStatusState, number> = {
  operational: 0,
  maintenance: 1,
  degraded: 2,
  outage: 3,
};

export function deriveGroupStatus(components: ServiceComponent[]): ServiceStatusState {
  let worst: ServiceStatusState = "operational";
  for (const comp of components) {
    if (STATUS_SEVERITY[comp.status] > STATUS_SEVERITY[worst]) {
      worst = comp.status;
    }
  }
  return worst;
}

export function deriveOverallStatus(groups: ServiceGroup[]): ServiceStatusState {
  let worst: ServiceStatusState = "operational";
  for (const group of groups) {
    const groupStatus = deriveGroupStatus(group.components);
    if (STATUS_SEVERITY[groupStatus] > STATUS_SEVERITY[worst]) {
      worst = groupStatus;
    }
  }
  return worst;
}

function impactToStatus(impact: IncidentImpact): ServiceStatusState {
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

function impactToUptimePct(impact: IncidentImpact): number {
  switch (impact) {
    case "critical":
      return 96.5;
    case "major":
      return 98.2;
    case "minor":
      return 99.6;
    case "maintenance":
      return 99.8;
    case "none":
    default:
      return 100;
  }
}

function toUtcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Deterministically computes a 90-day uptime history from local baseline + incident records.
 * Zero database reads required for quiet days (always 100% operational).
 */
export function compute90DayHistory(
  incidents: IncidentRecord[],
  componentId?: string,
  referenceDate: Date = new Date()
): DayUptimeRecord[] {
  const days: DayUptimeRecord[] = [];
  const endUtc = new Date(
    Date.UTC(
      referenceDate.getUTCFullYear(),
      referenceDate.getUTCMonth(),
      referenceDate.getUTCDate()
    )
  );
  const todayKey = toUtcDateKey(endUtc);

  const relevantIncidents = componentId
    ? incidents.filter((inc) => inc.affectedComponents.includes(componentId))
    : incidents;

  for (let offset = 89; offset >= 0; offset--) {
    const dayDate = new Date(endUtc);
    dayDate.setUTCDate(endUtc.getUTCDate() - offset);
    const dayKey = toUtcDateKey(dayDate);

    let worstStatus: ServiceStatusState = "operational";
    let minUptime = 100;
    const titles: string[] = [];

    for (const inc of relevantIncidents) {
      const startKey = inc.createdAt.slice(0, 10);
      const endKey = inc.resolvedAt
        ? inc.resolvedAt.slice(0, 10)
        : inc.status === "resolved"
          ? startKey
          : todayKey;

      if (dayKey >= startKey && dayKey <= endKey) {
        const mappedStatus = impactToStatus(inc.impact);
        if (STATUS_SEVERITY[mappedStatus] > STATUS_SEVERITY[worstStatus]) {
          worstStatus = mappedStatus;
        }
        const pct = impactToUptimePct(inc.impact);
        if (pct < minUptime) {
          minUptime = pct;
        }
        titles.push(inc.title);
      }
    }

    days.push({
      date: dayKey,
      status: worstStatus,
      uptimePct: minUptime,
      incidentCount: titles.length,
      incidentTitles: titles,
    });
  }

  return days;
}

export function computeAggregateUptime(history: DayUptimeRecord[]): number {
  if (history.length === 0) return 100;
  const total = history.reduce((acc, day) => acc + day.uptimePct, 0);
  return Math.round((total / history.length) * 100) / 100;
}
