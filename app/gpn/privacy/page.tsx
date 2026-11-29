import type { Metadata } from "next";
import AppLegalLayout from "@/components/apps/AppLegalLayout";
import { LegalSection } from "@/components/apps/AppLegalPrimitives";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Privacy Policy | GPN Notes",
  description:
    "Privacy Policy for GPN Notes Desktop Client for Windows: local-first SQLite vault, DPAPI protection, optional cloud sync, and anonymous OTA update checks.",
  alternates: {
    canonical: "https://gpn.apps.gauravpatil.site/privacy",
  },
  openGraph: {
    title: "Privacy Policy | GPN Notes",
    description:
      "GPN Notes keeps private notes stored locally on Windows with zero analytics, optional sync, and signed binary updates.",
    url: "https://gpn.apps.gauravpatil.site/privacy",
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
      name: "Privacy Policy",
      item: "https://gpn.apps.gauravpatil.site/privacy",
    },
  ],
};

export default function GpnPrivacyPage() {
  return (
    <AppLegalLayout app="gpn" title="Privacy Policy" lastUpdated="November 29, 2026">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <p className="text-zinc-900 dark:text-zinc-100 font-medium">
        Your privacy and local note ownership come first.
      </p>

      <p>
        This Privacy Policy explains how the GPN Notes desktop application operates on Microsoft
        Windows and clarifies what data stays exclusively on your workstation versus what is used
        when you explicitly opt into cloud synchronization.
      </p>

      <LegalSection id="zero-telemetry" heading="1. Information We Do Not Collect">
        <p>
          GPN Notes does not bundle advertising trackers, third-party analytics SDKs, or behavioral
          profiling. Specifically:
        </p>
        <ul className="list-disc pl-6 space-y-2 text-zinc-700 dark:text-zinc-300">
          <li>We never read, analyze, sell, or train AI models on your private notes.</li>
          <li>
            Offline Local Vault usage never requires an email address, login token, or remote
            network connection.
          </li>
          <li>
            Desktop update queries never include note titles, note bodies, file paths, or hardware
            fingerprints.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="local-storage" heading="2. Local SQLite &amp; Windows DPAPI Security">
        <p>
          <strong>Local-first vault.</strong> All notes, folders, search indexes, and pending
          edits are persisted inside your private SQLite database on your Windows profile. Local
          credentials and sensitive session keys are safeguarded using native Windows DPAPI
          protection.
        </p>
        <p>
          <strong>Optional cloud sync.</strong> If you choose to sign in to sync with{" "}
          <code className="font-mono text-sm">gpnotes.eu.cc</code> or open collaborative Yjs rooms,
          authentication tokens and synced note records are transmitted over HTTPS exclusively to
          serve your synchronized workspace across your signed-in devices.
        </p>
      </LegalSection>

      <LegalSection id="network-requests" heading="3. Anonymous OTA Update Requests">
        <p>
          To verify desktop software updates, GPN Notes sends an anonymous HTTPS request to{" "}
          <code className="font-mono text-sm">
            https://gphost.eu.cc/api/v1/releases/gpn/latest
          </code>{" "}
          carrying only platform target, CPU architecture, and installed version. Release payloads
          are verified against embedded Ed25519 Minisign public keys before disk staging.
        </p>
      </LegalSection>

      <LegalSection id="local-footprint" heading="4. Local State &amp; Clean Uninstallation">
        <p>
          GPN Notes stores desktop runtime and OTA recovery state locally inside{" "}
          <code className="font-mono text-sm">%LOCALAPPDATA%\GPN</code> and{" "}
          <code className="font-mono text-sm">%LOCALAPPDATA%\Gaurav Personal Notes</code>.
        </p>
        <p>
          When you uninstall via Windows Settings or{" "}
          <code className="font-mono text-sm">uninstall.exe</code>, background processes close
          politely, shortcuts and installation binaries are removed cleanly, and no external
          tracking or survey pages are opened.
        </p>
      </LegalSection>

      <LegalSection id="compliance" heading="5. Regulatory Alignment &amp; Disclosure">
        <p>
          In offline Local Vault mode, zero personal note data leaves your workstation under GDPR,
          CCPA/CPRA, or COPPA. If you have questions or security disclosures, contact{" "}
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
