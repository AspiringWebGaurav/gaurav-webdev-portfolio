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
  incidents: [
    {
      id: "inc-2026-12-10-csp-connect-src",
      title: "CSP connect-src Policy Block on Service Subdomains",
      impact: "minor",
      status: "resolved",
      affectedComponents: ["portfolio-web", "resume-portal", "recruiter-portal"],
      createdAt: "2026-12-10T11:25:00.000Z",
      resolvedAt: "2026-12-10T11:39:41.000Z",
      updates: [
        {
          id: "upd-2026-12-10-1",
          status: "investigating",
          message:
            "Client-side live status probes to resume.services.gauravpatil.site and contact.services.gauravpatil.site were blocked by a strict CSP connect-src policy following the status & footer rollout (54a2add).",
          timestamp: "2026-12-10T11:25:00.000Z",
        },
        {
          id: "upd-2026-12-10-2",
          status: "identified",
          message:
            "Isolated missing service subdomain origins in Next.js security headers configuration.",
          timestamp: "2026-12-10T11:32:00.000Z",
        },
        {
          id: "upd-2026-12-10-3",
          status: "resolved",
          message:
            "Updated CSP connect-src allowlist in commit 8f1183a to permit service subdomains. Verified all 20 live status checks pass cleanly.",
          timestamp: "2026-12-10T11:39:41.000Z",
        },
      ],
    },
    {
      id: "mnt-2026-12-09-gsi-ecosystem-sync",
      title: "GSI Desktop App Registration & Ecosystem Sync",
      impact: "maintenance",
      status: "resolved",
      affectedComponents: ["app-gsi", "gpops-hub", "portfolio-web"],
      createdAt: "2026-12-09T14:15:00.000Z",
      resolvedAt: "2026-12-09T14:36:48.000Z",
      updates: [
        {
          id: "upd-2026-12-09-1",
          status: "scheduled",
          message:
            "Scheduled ecosystem catalog update to onboard GSI (Windows taskbar network speed indicator) into portfolio showcase and GPOPS Hub.",
          timestamp: "2026-12-09T14:15:00.000Z",
        },
        {
          id: "upd-2026-12-09-2",
          status: "monitoring",
          message:
            "Deployed commit 28b8510 with GSI metadata, download links, and status telemetry registration.",
          timestamp: "2026-12-09T14:28:00.000Z",
        },
        {
          id: "upd-2026-12-09-3",
          status: "resolved",
          message:
            "GSI ecosystem integration completed with zero downtime across all portals.",
          timestamp: "2026-12-09T14:36:48.000Z",
        },
      ],
    },
    {
      id: "mnt-2026-12-06-webp-legal-refresh",
      title: "Subdomain Retirement, WebP Asset Optimization & Legal Refresh",
      impact: "maintenance",
      status: "resolved",
      affectedComponents: ["portfolio-web", "blog-docs", "app-sc"],
      createdAt: "2026-12-06T05:00:00.000Z",
      resolvedAt: "2026-12-06T08:52:59.000Z",
      updates: [
        {
          id: "upd-2026-12-06-1",
          status: "scheduled",
          message:
            "Rolling maintenance for SC JSON-LD structured data (e26374d), ecosystem apps showcase (c8070e1), and WebP asset compression for Vercel Hobby bandwidth efficiency (8b84212).",
          timestamp: "2026-12-06T05:00:00.000Z",
        },
        {
          id: "upd-2026-12-06-2",
          status: "monitoring",
          message:
            "Applied FloatingNav pathname cleanup (89997ca), tablet partner badge wrapping fix (0db5766), and removed retired subdomains from legal policies (5ffc617).",
          timestamp: "2026-12-06T07:53:00.000Z",
        },
        {
          id: "upd-2026-12-06-3",
          status: "resolved",
          message:
            "Edge assets re-cached and navigation routes verified across desktop and mobile viewports.",
          timestamp: "2026-12-06T08:52:59.000Z",
        },
      ],
    },
    {
      id: "mnt-2026-12-05-gpops-sse-detachment",
      title: "GPOPS Hub Portal & SSE Traffic Detachment Migration",
      impact: "maintenance",
      status: "resolved",
      affectedComponents: ["gpops-hub", "portfolio-web", "live-chat-assistant", "firebase-firestore"],
      createdAt: "2026-12-05T06:45:00.000Z",
      resolvedAt: "2026-12-05T07:14:23.000Z",
      updates: [
        {
          id: "upd-2026-12-05-1",
          status: "scheduled",
          message:
            "Migrating standalone app portals, /talk, and long-lived SSE listeners off the portfolio origin to gpops.eu.cc (edeaea0) to eliminate Vercel Hobby serverless burn.",
          timestamp: "2026-12-05T06:45:00.000Z",
        },
        {
          id: "upd-2026-12-05-2",
          status: "monitoring",
          message:
            "Detached legacy SSE routes and confirmed zero background polling loops remain on portfolio edge routes.",
          timestamp: "2026-12-05T07:02:00.000Z",
        },
        {
          id: "upd-2026-12-05-3",
          status: "resolved",
          message:
            "Migration complete. Monthly serverless invocation footprint stabilized below 1% of Hobby quota.",
          timestamp: "2026-12-05T07:14:23.000Z",
        },
      ],
    },
    {
      id: "mnt-2026-12-02-edge-prerender-ble",
      title: "Edge Crawl Docs Prerender, Firebase Lazy-Load & BLE Portal Launch",
      impact: "maintenance",
      status: "resolved",
      affectedComponents: ["portfolio-web", "blog-docs", "firebase-firestore", "app-ble"],
      createdAt: "2026-12-02T08:05:00.000Z",
      resolvedAt: "2026-12-02T13:40:53.000Z",
      updates: [
        {
          id: "upd-2026-12-02-1",
          status: "scheduled",
          message:
            "Launched static marketing and download portal for BLE (543d2a2) and registered BLE across the Apps Hub (43ffc0a).",
          timestamp: "2026-12-02T08:05:00.000Z",
        },
        {
          id: "upd-2026-12-02-2",
          status: "monitoring",
          message:
            "Deployed commit 2203f18 to prerender crawl docs at the edge, lazy-load firebase-admin, and trim middleware overhead.",
          timestamp: "2026-12-02T13:20:00.000Z",
        },
        {
          id: "upd-2026-12-02-3",
          status: "resolved",
          message:
            "Cold-start latencies reduced and BLE portal verified operational.",
          timestamp: "2026-12-02T13:40:53.000Z",
        },
      ],
    },
    {
      id: "inc-2026-12-01-rtdb-sse-contention",
      title: "RTDB Presence Channel Contention & SSE Timeout Spike",
      impact: "minor",
      status: "resolved",
      affectedComponents: ["firebase-firestore", "live-chat-assistant", "app-send2me"],
      createdAt: "2026-12-01T11:50:00.000Z",
      resolvedAt: "2026-12-01T12:43:36.000Z",
      updates: [
        {
          id: "upd-2026-12-01-1",
          status: "investigating",
          message:
            "Observed elevated SSE stream reconnects and RTDB presence write churn during concurrent sessions.",
          timestamp: "2026-12-01T11:50:00.000Z",
        },
        {
          id: "upd-2026-12-01-2",
          status: "identified",
          message:
            "Short serverless maxDuration and un-debounced presence updates caused premature stream teardowns.",
          timestamp: "2026-12-01T12:15:00.000Z",
        },
        {
          id: "upd-2026-12-01-3",
          status: "resolved",
          message:
            "Raised maxDuration to 300s, enabled shared RTDB channel lingering, and debounced presence sync in commit 17babd4.",
          timestamp: "2026-12-01T12:43:36.000Z",
        },
      ],
    },
    {
      id: "mnt-2026-11-30-isr-cache-routing",
      title: "ISR Cache Headers & Metadata Routing Optimization",
      impact: "maintenance",
      status: "resolved",
      affectedComponents: ["portfolio-web", "blog-docs"],
      createdAt: "2026-11-30T06:10:00.000Z",
      resolvedAt: "2026-11-30T06:32:42.000Z",
      updates: [
        {
          id: "upd-2026-11-30-1",
          status: "scheduled",
          message:
            "Tuning ISR caching boundaries, streaming responses, and canonical metadata routing (24d4dcd).",
          timestamp: "2026-11-30T06:10:00.000Z",
        },
        {
          id: "upd-2026-11-30-2",
          status: "resolved",
          message:
            "Edge cache hit ratio verified above 99%; maintenance completed with zero user impact.",
          timestamp: "2026-11-30T06:32:42.000Z",
        },
      ],
    },
    {
      id: "mnt-2026-11-29-gpn-sm-s2m-launch",
      title: "GPN, ScheduleMe & Send2Me v0.0.1 Portal Rollout",
      impact: "maintenance",
      status: "resolved",
      affectedComponents: ["app-gpn", "app-scheduleme", "app-send2me", "gphost-cdn"],
      createdAt: "2026-11-29T07:30:00.000Z",
      resolvedAt: "2026-11-29T15:17:25.000Z",
      updates: [
        {
          id: "upd-2026-11-29-1",
          status: "scheduled",
          message:
            "Enabled live v0.0.1 base installer downloads for GPN (38fcf71) and ScheduleMe (12b5405) with static caching.",
          timestamp: "2026-11-29T07:30:00.000Z",
        },
        {
          id: "upd-2026-11-29-2",
          status: "monitoring",
          message:
            "Published Send2Me portal routes (7b1ba8b) and locked canonical portal routing (677bc96).",
          timestamp: "2026-11-29T14:57:00.000Z",
        },
        {
          id: "upd-2026-11-29-3",
          status: "resolved",
          message:
            "All three desktop app portals and GPHost binary feeds verified operational.",
          timestamp: "2026-11-29T15:17:25.000Z",
        },
      ],
    },
    {
      id: "mnt-2026-11-28-cp-v001-launch",
      title: "CP v0.0.1 Live Download Launch & Static Cache Hardening",
      impact: "maintenance",
      status: "resolved",
      affectedComponents: ["app-cp", "gphost-cdn"],
      createdAt: "2026-11-28T16:20:00.000Z",
      resolvedAt: "2026-11-28T16:50:07.000Z",
      updates: [
        {
          id: "upd-2026-11-28-1",
          status: "scheduled",
          message:
            "Lifting CP maintenance hold and deploying live v0.0.1 installer portal, legal pages, and Vercel Hobby static optimization (6f29d50).",
          timestamp: "2026-11-28T16:20:00.000Z",
        },
        {
          id: "upd-2026-11-28-2",
          status: "resolved",
          message:
            "CP download pipeline and GPHost checksum verification passed end-to-end checks.",
          timestamp: "2026-11-28T16:50:07.000Z",
        },
      ],
    },
    {
      id: "mnt-2026-11-27-seo-llms-theme-sync",
      title: "AI Crawler Endpoints (llms.txt), Theme Sync & OG Build Fix",
      impact: "maintenance",
      status: "resolved",
      affectedComponents: ["blog-docs", "portfolio-web", "app-downex"],
      createdAt: "2026-11-27T09:00:00.000Z",
      resolvedAt: "2026-11-27T10:34:39.000Z",
      updates: [
        {
          id: "upd-2026-11-27-1",
          status: "scheduled",
          message:
            "Deployed Downex subdomain sitemap, JSON-LD breadcrumbs (ea5e351, 6fd1c69), and statically prerendered OG images (80886c8).",
          timestamp: "2026-11-27T09:00:00.000Z",
        },
        {
          id: "upd-2026-11-27-2",
          status: "monitoring",
          message:
            "Synchronized theme state across subdomains (fb9463b) and enabled llms.txt + markdown negotiation (bb4b929).",
          timestamp: "2026-11-27T10:10:00.000Z",
        },
        {
          id: "upd-2026-11-27-3",
          status: "resolved",
          message:
            "Zero Vercel build warnings confirmed; crawler and OG endpoints healthy.",
          timestamp: "2026-11-27T10:34:39.000Z",
        },
      ],
    },
    {
      id: "inc-2026-11-26-downex-cors-turnstile",
      title: "Downex Attestation CORS Preflight & Turnstile Layout Alignment",
      impact: "minor",
      status: "resolved",
      affectedComponents: ["app-downex", "cloudflare-turnstile", "resume-portal"],
      createdAt: "2026-11-26T14:05:00.000Z",
      resolvedAt: "2026-11-26T16:57:14.000Z",
      updates: [
        {
          id: "upd-2026-11-26-1",
          status: "investigating",
          message:
            "Desktop attestation requests to /api/downex/attest encountered CORS preflight rejections from browser contexts.",
          timestamp: "2026-11-26T14:05:00.000Z",
        },
        {
          id: "upd-2026-11-26-2",
          status: "identified",
          message:
            "Added explicit OPTIONS preflight and CORS response headers (ad7371d) and re-enabled v0.0.1 base app & extension downloads (bd642ff).",
          timestamp: "2026-11-26T14:26:00.000Z",
        },
        {
          id: "upd-2026-11-26-3",
          status: "resolved",
          message:
            "Resolved responsive Turnstile widget symmetry in ResumeGateModal (ec2673d); attestation and verification gates nominal.",
          timestamp: "2026-11-26T16:57:14.000Z",
        },
      ],
    },
    {
      id: "inc-2026-11-25-downex-proxy-hwid",
      title: "Downex Binary Download Proxy Stale Cache & HWID Normalization",
      impact: "major",
      status: "resolved",
      affectedComponents: ["app-downex", "gphost-cdn", "upstash-redis"],
      createdAt: "2026-11-25T07:15:00.000Z",
      resolvedAt: "2026-11-25T10:03:52.000Z",
      updates: [
        {
          id: "upd-2026-11-25-1",
          status: "investigating",
          message:
            "Users reported mismatched installer checksums and inconsistent device HWID matching across SSE and attestation endpoints.",
          timestamp: "2026-11-25T07:15:00.000Z",
        },
        {
          id: "upd-2026-11-25-2",
          status: "identified",
          message:
            "Rebuilt DownexSetup.exe SHA-256 checksum (9803d40), normalized HWID casing across SSE/attest (36b398e), and introduced same-origin streaming download route (d15592d).",
          timestamp: "2026-11-25T07:40:00.000Z",
        },
        {
          id: "upd-2026-11-25-3",
          status: "monitoring",
          message:
            "Disabled stale browser caching on the same-origin download proxy (9d18562) and temporarily paused portal during final marquee verification (0102f26).",
          timestamp: "2026-11-25T08:02:00.000Z",
        },
        {
          id: "upd-2026-11-25-4",
          status: "resolved",
          message:
            "Verified SHA-256 integrity and zero-cache streaming headers across all edge nodes.",
          timestamp: "2026-11-25T10:03:52.000Z",
        },
      ],
    },
    {
      id: "mnt-2026-11-24-legal-sqlite-policy",
      title: "Legal Navigation Alignment & SQLite Persistence Policy Update",
      impact: "maintenance",
      status: "resolved",
      affectedComponents: ["app-downex", "app-cp", "blog-docs"],
      createdAt: "2026-11-24T05:15:00.000Z",
      resolvedAt: "2026-11-24T05:40:57.000Z",
      updates: [
        {
          id: "upd-2026-11-24-1",
          status: "scheduled",
          message:
            "Standardizing 4-column edge-to-edge legal footers and updating SQLite local persistence disclosures (a7f4781, c222523).",
          timestamp: "2026-11-24T05:15:00.000Z",
        },
        {
          id: "upd-2026-11-24-2",
          status: "resolved",
          message:
            "Legal and documentation pages deployed with consistent layout.",
          timestamp: "2026-11-24T05:40:57.000Z",
        },
      ],
    },
    {
      id: "inc-2026-11-20-sm-image-quota-burn",
      title: "ScheduleMe Image Optimization Quota-Burn Mitigation",
      impact: "minor",
      status: "resolved",
      affectedComponents: ["app-scheduleme", "portfolio-web"],
      createdAt: "2026-11-20T10:10:00.000Z",
      resolvedAt: "2026-11-20T10:29:39.000Z",
      updates: [
        {
          id: "upd-2026-11-20-1",
          status: "investigating",
          message:
            "Detected unnecessary Vercel Image Optimization transformations on ScheduleMe portal assets.",
          timestamp: "2026-11-20T10:10:00.000Z",
        },
        {
          id: "upd-2026-11-20-2",
          status: "resolved",
          message:
            "Replaced raster assets with inline vector SVG (7a57d75) and published ScheduleMe user guide docs (f84b7c7), eliminating image quota burn.",
          timestamp: "2026-11-20T10:29:39.000Z",
        },
      ],
    },
    {
      id: "mnt-2026-11-18-cp-maintenance-hold",
      title: "CP Download Portal Maintenance Lock",
      impact: "maintenance",
      status: "resolved",
      affectedComponents: ["app-cp", "gphost-cdn"],
      createdAt: "2026-11-18T06:40:00.000Z",
      resolvedAt: "2026-11-18T06:58:24.000Z",
      updates: [
        {
          id: "upd-2026-11-18-1",
          status: "scheduled",
          message:
            "Placed CP downloads under scheduled maintenance hold (8530243) while preparing v0.0.1 base installer packaging.",
          timestamp: "2026-11-18T06:40:00.000Z",
        },
        {
          id: "upd-2026-11-18-2",
          status: "resolved",
          message:
            "Maintenance gate active and verified; users cleanly informed of upcoming release.",
          timestamp: "2026-11-18T06:58:24.000Z",
        },
      ],
    },
  ],
  updatedAt: "2026-12-10T11:39:41.000Z",
  version: 1,
};

/**
 * Merges persisted Firestore incidents with commit-grounded seed history.
 * Persisted records override matching IDs; result is sorted newest-first.
 */
export function mergeStatusIncidents(
  persistedIncidents: IncidentRecord[] | undefined | null,
  seedIncidents: IncidentRecord[] = SEED_STATUS_DATA.incidents
): IncidentRecord[] {
  const byId = new Map<string, IncidentRecord>();
  for (const inc of seedIncidents) {
    byId.set(inc.id, inc);
  }
  if (Array.isArray(persistedIncidents)) {
    for (const inc of persistedIncidents) {
      if (inc && inc.id) {
        byId.set(inc.id, inc);
      }
    }
  }
  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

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
