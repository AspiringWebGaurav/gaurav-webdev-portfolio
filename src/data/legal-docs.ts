import { BASE_VERSION, STORAGE_KEYS } from "@/lib/ota";

export type SubViewId = "steps" | "terms" | "privacy" | "security" | "aup";

export interface LegalSection {
  id: string;
  heading: string;
  summary: string;
  body: string;
}

export interface LegalDocConfig {
  id: Exclude<SubViewId, "steps">;
  navTitle: string;
  pageTitle: string;
  meta: string;
  subtitle: string;
  calloutLabel: string;
  calloutText: string;
  sections: LegalSection[];
}

export interface PipelineStep {
  step: string;
  title: string;
  tone: string;
  detail: string;
}

export const NAV_LINKS: Array<{ id: SubViewId; label: string }> = [
  { id: "steps", label: "Pipeline" },
  { id: "terms", label: "Terms" },
  { id: "privacy", label: "Privacy" },
  { id: "security", label: "Security" },
  { id: "aup", label: "AUP" },
];

export const PIPELINE_STEPS: PipelineStep[] = [
  {
    step: "1",
    title: "Checking (CHECKING...)",
    tone: "bg-slate-100 text-slate-700",
    detail:
      "Silent boot check (2.5s), online reconnect, visible focus (30s cooldown), and 60s active-tab polling when server OTA configuration is present; returns cleanly to KEY PENDING standby on manual click when unset.",
  },
  {
    step: "2",
    title: "Available (UPDATE AVAILABLE)",
    tone: "bg-emerald-50 text-emerald-700",
    detail: "Strict semver check; 3s visibility pause before payload streaming begins.",
  },
  {
    step: "3",
    title: "Downloading (1%–100%)",
    tone: "bg-emerald-50 text-emerald-700",
    detail: "60fps GPU scaleX progress bar, 550ms 1% settle hold, 20s stall detector, 120s max timeout.",
  },
  {
    step: "4",
    title: "Verifying (VERIFYING)",
    tone: "bg-indigo-50 text-indigo-700",
    detail: "1s hold; GP__OTA1 AES-256-GCM decrypt + SHA-256 digest verification.",
  },
  {
    step: "5",
    title: "Installing (INSTALLING)",
    tone: "bg-sky-50 text-sky-700",
    detail: "1.5s hold; commits verified payload to localStorage + IndexedDB dual-mirror.",
  },
  {
    step: "6",
    title: "Patching (PATCHING)",
    tone: "bg-violet-50 text-violet-700",
    detail: "1s hold; rolls version digits and dispatches gp:update-ready.",
  },
  {
    step: "7",
    title: "Reload Overlay",
    tone: "bg-emerald-50 text-emerald-700",
    detail: "Frosted-glass reload veil (Updating to V... / Reloading website…) before window.location.reload().",
  },
  {
    step: "8",
    title: "Terminal & Probation",
    tone: "bg-amber-50 text-amber-700",
    detail: `Immediate clean-boot health commit (markProbationHealthy) + 2-strike rollback to V${BASE_VERSION}.`,
  },
];

export const LEGAL_DOCS: Record<Exclude<SubViewId, "steps">, LegalDocConfig> = {
  terms: {
    id: "terms",
    navTitle: "Terms of Use",
    pageTitle: "Terms of Use",
    meta: `Effective: Jan 1, 2026 · Gaurav Patil — Portfolio V${BASE_VERSION}`,
    subtitle:
      "Plain-English terms covering Gaurav Patil — Portfolio intellectual property, client-side OTA verification, local browser storage, and consulting inquiries.",
    calloutLabel: "Summary:",
    calloutText:
      "Gaurav Patil — Portfolio publishes verified static releases and project documentation. Direct inquiries can reach hello@gauravpatil.site or",
    sections: [
      {
        id: "terms-license",
        heading: "1. Content & Permitted Use",
        summary: "Portfolio showcase, engineering case studies, and linked public portals.",
        body: "All original project write-ups, architecture notes, and visual assets showcased on Gaurav Patil — Portfolio are presented for engineering review, hiring, and client evaluation. Unauthorized redistribution or misrepresentation of client case studies is prohibited.",
      },
      {
        id: "terms-ota",
        heading: "2. OTA Manifests & Verification",
        summary: "When enabled, manifests load over HTTPS from gphost.eu.cc and stream from Cloudflare R2. Untrusted origins are blocked automatically.",
        body: "Payloads are unpacked from GP__OTA1 AES-256-GCM containers and checked against SHA-256 digests before staging. Any mismatch triggers automatic local quarantine.",
      },
      {
        id: "terms-warranty",
        heading: "3. Warranty & Rollback",
        summary: `Corrupt builds are blacklisted locally, and unstable builds roll back to V${BASE_VERSION} after two failed boots.`,
        body: "This portfolio and its companion OTA update pipeline are provided \"as is\" without warranty of any kind. Contact hello@gauravpatil.site for questions or licensing requests.",
      },
      {
        id: "terms-support",
        heading: "4. Optional Open-Source Support",
        summary: "Voluntary contributions on coffee.patilgaurav.cv help cover hosting for free, ad-free tools.",
        body: "Optional support payments are processed separately through Razorpay or UPI at https://coffee.patilgaurav.cv. Contributions are voluntary appreciation gifts and do not create commercial service obligations or SLA licenses.",
      },
      {
        id: "terms-newsletter",
        heading: "5. Service Updates & Newsletter",
        summary: "Using verified portfolio services binds your email to Gaurav's Newsletter and policy-update notices.",
        body: "When you verify your email to use any portfolio service (Contact inquiries, Resume Portal, Recruiter Portal, Live Chat, or Talk), your email address is added to Gaurav's Newsletter list for ecosystem releases and important policy updates. Every email includes a quiet Unsubscribe link so you can opt out at any time.",
      },
    ],
  },
  privacy: {
    id: "privacy",
    navTitle: "Privacy Policy",
    pageTitle: "Privacy Policy",
    meta: "Updated: January 1, 2026 · Gaurav Patil — Portfolio",
    subtitle:
      "Zero telemetry, zero third-party ad tracking, and zero hidden analytics. Everything runs locally in your browser.",
    calloutLabel: "In short:",
    calloutText: "No tracking cookies or analytics beacons; optional OTA checks contact gphost.eu.cc only when configured. Questions: hello@gauravpatil.site or",
    sections: [
      {
        id: "privacy-telemetry",
        heading: "1. Zero Telemetry Guarantee",
        summary: "Zero analytics, ad trackers, cookies, or fingerprinting scripts.",
        body: "Gaurav Patil — Portfolio does not collect personal telemetry, IP logs, or behavioral profiles. Inquiry drafts prepared in the Contact section stay in your browser until you choose to send an email to hello@gauravpatil.site.",
      },
      {
        id: "privacy-network",
        heading: "2. Network Requests",
        summary: "OTA update checks remain strictly silent and skip network requests until server configuration is supplied.",
        body: "Opening ?view=steps, ?view=terms, ?view=privacy, ?view=security, or ?view=aup skips all OTA network timers.",
      },
      {
        id: "privacy-local-storage",
        heading: "3. Browser Storage Keys (localStorage)",
        summary: "Four localStorage keys + IndexedDB mirror (gp_ota_store), never transmitted off-device.",
        body: `${STORAGE_KEYS.version} (active version), ${STORAGE_KEYS.quarantine} (bad builds), ${STORAGE_KEYS.probation} (health flag), and ${STORAGE_KEYS.htmlCache} (staged HTML). Clearing localStorage resets everything back to V${BASE_VERSION}.`,
      },
      {
        id: "privacy-support",
        heading: "4. Optional Support Gateway",
        summary: "No card, bank, or UPI credentials are collected or stored on portfolio servers.",
        body: "When you visit https://coffee.patilgaurav.cv to leave optional support, payments are handled directly by Razorpay or your UPI app under their own privacy policies.",
      },
      {
        id: "privacy-newsletter",
        heading: "5. Verified Service Emails & Unsubscribe",
        summary: "Service emails are stored securely for newsletter & policy updates — never sold or shared with advertisers.",
        body: "When you verify your email through any portfolio service (Contact, Resume, Recruiter, Live Chat, or Talk), it is stored permanently in the newsletter database to deliver release notes and policy updates. You may opt out at any time using the Unsubscribe link in any email; once unsubscribed, future service syncs will not re-subscribe you.",
      },
    ],
  },
  security: {
    id: "security",
    navTitle: "Security & Integrity",
    pageTitle: "Security & Integrity",
    meta: "GP__OTA1 · AES-256-GCM · SHA-256",
    subtitle:
      "End-to-end cryptographic verification, origin allowlisting, and dual-mirror persistence standards for Gaurav Patil — Portfolio.",
    calloutLabel: "Verification Standard:",
    calloutText: "Every OTA payload is authenticated with GP__OTA1 AES-256-GCM and verified against SHA-256 before staging. Security disclosures: hello@gauravpatil.site or",
    sections: [
      {
        id: "security-crypto",
        heading: "1. GP__OTA1 Authenticated Encryption",
        summary: "Corrupt or tampered payloads fail GCM tag verification and are rejected before execution.",
        body: "Release containers are decrypted in-browser via Web Crypto AES-GCM with a 16-byte authentication tag and verified against the manifest SHA-256 digest.",
      },
      {
        id: "security-origins",
        heading: "2. Origin Allowlist & Transport Security",
        summary: "Only trusted gphost.eu.cc and Cloudflare R2 origins are permitted.",
        body: "All manifest and binary fetches pass isAllowedUrl() before any network request is initiated, blocking untrusted redirects or injected origins. Server-only API keys never ship to the browser.",
      },
      {
        id: "security-persistence",
        heading: "3. Dual-Mirror Persistence & Quarantine",
        summary: "Verified builds persist in localStorage + IndexedDB without re-downloading.",
        body: "Corrupt builds are quarantined locally so they are never re-fetched, while verified builds are committed across both localStorage and IndexedDB for resilient loads.",
      },
    ],
  },
  aup: {
    id: "aup",
    navTitle: "Acceptable Use Policy",
    pageTitle: "Acceptable Use Policy",
    meta: "Gaurav Patil — Portfolio · GPHost · OTA Distribution",
    subtitle:
      "Guidelines for fair, safe, and responsible interaction with Gaurav Patil — Portfolio, companion portals, and OTA release channels.",
    calloutLabel: "Zero-Abuse Standard:",
    calloutText: "Portfolio endpoints and linked ecosystem portals are maintained for legitimate evaluation and software delivery. Report abuse to hello@gauravpatil.site or",
    sections: [
      {
        id: "aup-permitted",
        heading: "1. Permitted Usage & Review",
        summary: "Browse case studies, evaluate live ecosystem portals, and verify signed GP__OTA1 releases.",
        body: "Recruiters, engineering leaders, and clients may inspect published portfolio work, download official desktop utilities from linked portals, and contact hello@gauravpatil.site for project inquiries.",
      },
      {
        id: "aup-prohibited",
        heading: "2. Prohibited Abuse & Rate Limits",
        summary: "No automated scraping floods, spoofed release manifests, or binary tampering.",
        body: "Running synthetic polling loops against OTA endpoints, attempting to tamper with GP__OTA1 containers, or abusing contact links for spam is strictly prohibited.",
      },
      {
        id: "aup-enforcement",
        heading: "3. Enforcement & Quarantine",
        summary: "Tampered builds are quarantined automatically and abusive traffic is blocked.",
        body: "Non-compliant manifests or corrupted artifacts are rejected by client verification, and abusive access to ecosystem endpoints is revoked immediately.",
      },
    ],
  },
};
