import type { Metadata } from "next";
import AppLegalLayout from "@/components/apps/AppLegalLayout";
import { LegalSection } from "@/components/apps/AppLegalPrimitives";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Privacy Policy | ScheduleMe",
  description:
    "Zero-Telemetry Privacy Policy for ScheduleMe for Windows. Local SQLite timer storage, zero analytics, and anonymous signed update checks.",
  alternates: {
    canonical: "https://sm.apps.gauravpatil.site/privacy",
  },
  openGraph: {
    title: "Privacy Policy | ScheduleMe",
    description:
      "ScheduleMe runs offline on Windows with zero telemetry, zero accounts, and local-only timer history.",
    url: "https://sm.apps.gauravpatil.site/privacy",
    siteName: "ScheduleMe",
  },
};

const breadcrumbJsonLd = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "ScheduleMe",
      item: "https://sm.apps.gauravpatil.site",
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "Privacy Policy",
      item: "https://sm.apps.gauravpatil.site/privacy",
    },
  ],
};

export default function ScheduleMePrivacyPage() {
  return (
    <AppLegalLayout app="sm" title="Privacy Policy" lastUpdated="November 29, 2026">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <p className="text-zinc-900 dark:text-zinc-100 font-medium">
        Your privacy and local machine autonomy come first.
      </p>

      <p>
        This Privacy Policy explains how ScheduleMe operates on Microsoft Windows and clarifies what
        information never leaves your workstation. ScheduleMe is built on a local-first,
        zero-telemetry design: no user accounts, no analytics SDKs, and no remote tracking.
      </p>

      <LegalSection id="zero-telemetry" heading="1. Information We Do Not Collect">
        <p>
          ScheduleMe does not bundle advertising frameworks, crash telemetry trackers, or usage
          analytics. Specifically, ScheduleMe never collects or transmits:
        </p>
        <ul className="list-disc pl-6 space-y-2 text-zinc-700 dark:text-zinc-300">
          <li>Scheduled shutdown, restart, or sleep timestamps or task history.</li>
          <li>Running application lists, open windows, files, or clipboard contents.</li>
          <li>Personal email addresses, browsing history, or user behavioral profiles.</li>
        </ul>
      </LegalSection>

      <LegalSection id="local-isolation" heading="2. Strictly Local Timer Execution">
        <p>
          <strong>OS waitable timers.</strong> Countdown execution runs entirely inside local Win32
          user-mode waitable timers. No background heartbeat pings or remote cloud relays are
          required to schedule or trigger power actions.
        </p>
        <p>
          <strong>Local history.</strong> Completed and cancelled schedule entries live exclusively
          on your local workstation inside your private Windows user profile.
        </p>
      </LegalSection>

      <LegalSection id="network-requests" heading="3. Minimal Network Requests (Updates Only)">
        <p>
          Scheduling power actions uses <strong>0 bytes</strong> of network traffic. The only
          outbound HTTPS requests ScheduleMe makes are anonymous release manifest lookups and signed
          binary downloads from{" "}
          <code className="font-mono text-sm">https://gphost.eu.cc</code> (backed by Cloudflare R2
          edge storage).
        </p>
        <p>
          Update requests use standard TLS/HTTP transport headers without personally identifiable
          tokens, tracking cookies, or local filesystem metadata.
        </p>
      </LegalSection>

      <LegalSection id="local-footprint" heading="4. Local State &amp; Clean Uninstallation">
        <p>
          ScheduleMe stores lightweight state files locally inside{" "}
          <code className="font-mono text-sm">%LOCALAPPDATA%\ScheduleMe</code> (including{" "}
          <code className="font-mono text-sm">scheduleme.db</code> and OTA version/rollback state)
          exclusively to keep schedules and updates reliable.
        </p>
        <p>
          When you uninstall ScheduleMe via Windows Settings or{" "}
          <code className="font-mono text-sm">uninstall.exe</code>, background processes close
          silently, shortcuts and registry entries are cleaned, and no external survey webpages are
          ever opened.
        </p>
      </LegalSection>

      <LegalSection id="compliance" heading="5. Regulatory Alignment &amp; Disclosure">
        <p>
          Because ScheduleMe does not collect, sell, or store personal data under GDPR, CCPA/CPRA,
          or COPPA, your workstation remains strictly under your own control.
        </p>
        <p>
          For security or privacy inquiries, contact{" "}
          <a
            href="mailto:hello@gauravpatil.site"
            className="text-zinc-950 dark:text-zinc-50 underline underline-offset-4 hover:text-emerald-600 dark:hover:text-emerald-400"
          >
            hello@gauravpatil.site
          </a>
          .
        </p>
      </LegalSection>
    </AppLegalLayout>
  );
}
