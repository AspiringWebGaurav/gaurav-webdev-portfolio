import type { Metadata } from "next";
import AppLegalLayout, { AppLegalLink } from "@/components/apps/AppLegalLayout";
import { LegalSection } from "@/components/apps/AppLegalPrimitives";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Acceptance of Use (AOU) | ScheduleMe",
  description:
    "End User Acceptance of Use (AOU) agreement for ScheduleMe Desktop Client v0.0.1 and automated power scheduling.",
  alternates: {
    canonical: "https://sm.apps.gauravpatil.site/aou",
  },
  openGraph: {
    title: "Acceptance of Use (AOU) | ScheduleMe",
    description: "End User Acceptance of Use & Operational Policy for ScheduleMe for Windows.",
    url: "https://sm.apps.gauravpatil.site/aou",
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
      name: "Acceptance of Use (AOU)",
      item: "https://sm.apps.gauravpatil.site/aou",
    },
  ],
};

export default function ScheduleMeAouPage() {
  return (
    <AppLegalLayout app="sm" title="Acceptance of Use (AOU)" lastUpdated="November 29, 2026">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <p className="text-zinc-900 dark:text-zinc-100 font-medium">
        Operational agreement for installing and running ScheduleMe.
      </p>

      <p>
        This Acceptance of Use (&ldquo;AOU&rdquo;) Policy supplements our{" "}
        <AppLegalLink slug="sm" href="/terms">
          Terms of Use
        </AppLegalLink>{" "}
        and applies whenever you install, execute, or update ScheduleMe on Microsoft Windows.
      </p>

      <LegalSection id="acceptance" heading="1. Agreement on Installation">
        <p>
          By downloading or running <code className="font-mono text-sm">SmSetup.exe</code> (
          <code className="font-mono text-sm">v0.0.1</code>) or accepting subsequent automatic
          binary updates, you confirm that you accept these usage conditions and our{" "}
          <AppLegalLink slug="sm" href="/privacy">
            Privacy Policy
          </AppLegalLink>
          . If you disagree, do not install or run the application.
        </p>
      </LegalSection>

      <LegalSection id="system-integration" heading="2. System Tray &amp; Startup Behavior">
        <p>
          <strong>Tray standby.</strong> ScheduleMe stays ready in your Windows notification tray
          with near-zero CPU overhead so scheduled countdowns remain accurate even when the main
          window is closed.
        </p>
        <p>
          <strong>Polite exit &amp; uninstall.</strong> You can cancel active timers, toggle startup
          behavior in Settings, or uninstall silently via Windows Installed Apps at any time.
        </p>
      </LegalSection>

      <LegalSection id="workstation-safety" heading="3. Workstation &amp; Data Safety">
        <p>
          ScheduleMe invokes official Windows power APIs for Shutdown, Restart, and Sleep. You are
          responsible for saving open documents and closing critical background jobs before an armed
          timer reaches zero.
        </p>
      </LegalSection>

      <LegalSection id="prohibited" heading="4. Integrity Rules &amp; Prohibited Use">
        <p>You agree not to use ScheduleMe or its CDN distribution channels to:</p>
        <ul className="list-disc pl-6 space-y-2 text-zinc-700 dark:text-zinc-300">
          <li>Abuse, scrape at scale, or flood GPHost release endpoints.</li>
          <li>
            Inject unauthorized code, tamper with update binaries, or bypass hardware/version
            quarantine safeguards.
          </li>
          <li>
            Redistribute altered executables carrying official ScheduleMe branding or certificates.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="contact" heading="5. Inquiries &amp; Updates">
        <p>
          For questions regarding acceptable use or workstation deployment, contact{" "}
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
