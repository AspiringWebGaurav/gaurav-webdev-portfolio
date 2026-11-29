import type { Metadata } from "next";
import AppLegalLayout, { AppLegalLink } from "@/components/apps/AppLegalLayout";
import { LegalSection } from "@/components/apps/AppLegalPrimitives";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Acceptance of Use (AOU) | GPN Notes",
  description:
    "End User Acceptance of Use (AOU) agreement for GPN Notes Desktop Client v0.0.1, local vault storage, and dynamic updates.",
  alternates: {
    canonical: "https://gpn.apps.gauravpatil.site/aou",
  },
  openGraph: {
    title: "Acceptance of Use (AOU) | GPN Notes",
    description: "End User Acceptance of Use & Operational Policy for GPN Notes for Windows.",
    url: "https://gpn.apps.gauravpatil.site/aou",
    siteName: "GPN Notes",
  },
};

const breadcrumbJsonLd = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "GPN Notes",
      item: "https://gpn.apps.gauravpatil.site",
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "Acceptance of Use (AOU)",
      item: "https://gpn.apps.gauravpatil.site/aou",
    },
  ],
};

export default function GpnAouPage() {
  return (
    <AppLegalLayout app="gpn" title="Acceptance of Use (AOU)" lastUpdated="November 29, 2026">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <p className="text-zinc-900 dark:text-zinc-100 font-medium">
        Operational agreement for installing and running GPN Notes for Windows.
      </p>

      <p>
        This Acceptance of Use (&ldquo;AOU&rdquo;) Policy supplements our{" "}
        <AppLegalLink slug="gpn" href="/terms">
          Terms of Use
        </AppLegalLink>{" "}
        and applies whenever you install, execute, or update GPN Notes on Microsoft Windows.
      </p>

      <LegalSection id="acceptance" heading="1. Agreement on Installation">
        <p>
          By downloading or running <code className="font-mono text-sm">GpnSetup.exe</code> (
          <code className="font-mono text-sm">v0.0.1</code>) or accepting subsequent automatic
          binary updates, you confirm that you accept these usage conditions and our{" "}
          <AppLegalLink slug="gpn" href="/privacy">
            Privacy Policy
          </AppLegalLink>
          . If you disagree, do not install or run the application.
        </p>
      </LegalSection>

      <LegalSection id="system-integration" heading="2. System Tray &amp; Sync Controls">
        <p>
          <strong>Background tray standby.</strong> GPN Notes stays accessible from the Windows
          notification tray for rapid capture and instant startup while deferring any OTA restarts
          while you are actively typing.
        </p>
        <p>
          <strong>Offline-first freedom.</strong> You may remain strictly in local SQLite vault
          mode or sign out of cloud sync at any time without losing access to locally stored notes.
        </p>
      </LegalSection>

      <LegalSection id="storage" heading="3. Vault Backups &amp; Credential Hygiene">
        <p>
          Because local-only databases are stored under your Windows profile without external copies
          when cloud sync is off, you remain responsible for exporting or backing up critical local
          notes prior to OS resets or hardware changes.
        </p>
      </LegalSection>

      <LegalSection id="prohibited" heading="4. Integrity Rules &amp; Prohibited Use">
        <p>You agree not to use GPN Notes or its CDN distribution channels to:</p>
        <ul className="list-disc pl-6 space-y-2 text-zinc-700 dark:text-zinc-300">
          <li>Abuse, scrape at scale, or flood GPHost release or sync endpoints.</li>
          <li>
            Inject malicious code, tamper with update binaries, or bypass hardware/version
            quarantine checks.
          </li>
          <li>
            Redistribute modified executables carrying official GPN Notes branding or certificates.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="contact" heading="5. Inquiries &amp; Updates">
        <p>
          For questions regarding acceptable use or desktop deployment, contact{" "}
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
