import type { Metadata } from "next";
import AppLegalLayout, { AppLegalLink } from "@/components/apps/AppLegalLayout";
import { LegalSection, LegalHashBox } from "@/components/apps/AppLegalPrimitives";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Terms of Use | GPN Notes",
  description:
    "Terms of Use governing GPN Notes Desktop Client (v0.0.1 Base Foundation), local encrypted SQLite storage, optional sync, and dynamic OTA updates.",
  alternates: {
    canonical: "https://gpn.apps.gauravpatil.site/terms",
  },
  openGraph: {
    title: "Terms of Use | GPN Notes",
    description:
      "Terms of Use for GPN Notes for Windows, offline-first personal notes, and signed binary updates.",
    url: "https://gpn.apps.gauravpatil.site/terms",
    siteName: "GPN Notes",
  },
};

const GPN_SHA256 =
  "40501891bd8fab6f41af402d4b244d98a32489aaf7102a93417013f9b6a7ba02";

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
      name: "Terms of Use",
      item: "https://gpn.apps.gauravpatil.site/terms",
    },
  ],
};

export default function GpnTermsPage() {
  return (
    <AppLegalLayout app="gpn" title="Terms of Use" lastUpdated="November 29, 2026">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <p className="text-zinc-900 dark:text-zinc-100 font-medium">
        Thank you for using GPN Notes!
      </p>

      <p>
        These Terms of Use apply to your use of GPN Notes for Microsoft Windows (Desktop
        Foundation <code className="font-mono text-sm">v0.0.1</code>), system tray standby
        services, and dynamic edge update delivery (collectively, &ldquo;Services&rdquo;). These
        Terms form an agreement between you and GPN Notes (maintained by Gaurav Patil). By
        downloading, installing, or using our Services, you agree to these Terms.
      </p>

      <LegalSection id="services" heading="1. Using Our Services">
        <p>
          <strong>What we provide.</strong> GPN Notes for Windows is a fast, local-first desktop
          notes workspace built with Rust and Tauri. It provides local SQLite storage with full-text
          search, Windows DPAPI protection, optional cloud synchronization with{" "}
          <code className="font-mono text-sm">gpnotes.eu.cc</code>, and Yjs CRDT collaboration.
        </p>
        <p>
          <strong>System requirements.</strong> You are responsible for maintaining a compatible
          Microsoft Windows 10/11 (64-bit) workstation and safeguarding your own OS user credentials
          and recovery backups.
        </p>
        <p>
          <strong>No kernel hooks.</strong> GPN Notes operates strictly within standard Windows
          user-mode APIs and does not install kernel-mode drivers or inspect unrelated applications.
        </p>
      </LegalSection>

      <LegalSection id="content-ownership" heading="2. Local Vault &amp; Content Ownership">
        <p>
          <strong>Your notes stay yours.</strong> You retain 100% ownership and all intellectual
          property rights in notes, attachments, and workspaces you create within GPN Notes. We claim
          no rights over your content.
        </p>
        <p>
          <strong>Offline independence.</strong> You may run the desktop client purely offline in
          Local Vault mode without authenticating to cloud servers. When cloud sync is not active,
          zero notes leave your machine and we cannot recover erased local databases.
        </p>
      </LegalSection>

      <LegalSection id="acceptable-use" heading="3. Permitted Use &amp; Code of Conduct">
        <p>
          We provide GPN Notes for personal knowledge management, drafting, and authorized team
          notes collaboration. You agree not to misuse the desktop software, sync infrastructure, or
          update endpoints. You must not:
        </p>
        <ul className="list-disc pl-6 space-y-2 text-zinc-700 dark:text-zinc-300">
          <li>
            Disrupt, overload, flood, or launch denial-of-service attacks against{" "}
            <code className="font-mono text-sm">gpnotes.eu.cc</code> or GPHost Cloudflare R2 update
            endpoints.
          </li>
          <li>
            Spoof release manifests, forge Ed25519 signatures, or redistribute altered binaries
            carrying official GPN Notes branding.
          </li>
          <li>
            Store malicious payloads or use collaborative features to abuse or harass other users
            in violation of applicable law.
          </li>
        </ul>
        <p>
          <strong>Installer verification.</strong> The official Windows setup package (
          <code className="font-mono text-sm">GpnSetup.exe</code>,{" "}
          <code className="font-mono text-sm">v0.0.1</code>) is distributed via{" "}
          <code className="font-mono text-sm">https://gpn.apps.gauravpatil.site</code>,{" "}
          <code className="font-mono text-sm">https://gpnotes.eu.cc</code>, and{" "}
          <code className="font-mono text-sm">https://gphost.eu.cc</code> with verified SHA-256
          digest:
        </p>
        <LegalHashBox hash={GPN_SHA256} />
      </LegalSection>

      <LegalSection
        id="anti-tampering"
        heading="4. Software Integrity &amp; Hardware Ban Enforcement"
        tone="red"
      >
        <p>
          <strong>Protection against tampering.</strong> Unauthorized binary patching, memory
          injection, DLL hijacking, reverse-engineering cracking, or tampering with embedded update
          verification checks is strictly prohibited on official builds.
        </p>
        <p>
          <strong>Ecosystem enforcement.</strong> Bypassing cryptographic checks or attempting to
          inject tampered update payloads triggers automated local rollback quarantine and may
          result in permanent machine and hardware-level bans across official Gaurav Patil
          ecosystem distribution services.
        </p>
      </LegalSection>

      <LegalSection id="updates-license" heading="5. Software License &amp; Dynamic Updates">
        <p>
          <strong>Software license.</strong> GPN Notes desktop releases are made available free of
          charge for compliant personal and workstation use in accordance with these Terms.
        </p>
        <p>
          <strong>Silent binary handoffs.</strong> Once base release{" "}
          <code className="font-mono text-sm">v0.0.1</code> is installed, GPN Notes checks for
          updates quietly, verifies Minisign Ed25519 signatures and PE headers in memory, defers
          restarts while you are actively typing in a note, performs atomic NTFS swaps, and rolls
          back automatically if a probationary boot fails.
        </p>
      </LegalSection>

      <LegalSection id="disclaimers" heading="6. Disclaimers &amp; Backup Responsibility">
        <p>
          THE SOFTWARE IS PROVIDED &ldquo;AS IS&rdquo;, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
          IMPLIED, INCLUDING BUT NOT LIMITED TO WARRANTIES OF MERCHANTABILITY, FITNESS FOR A
          PARTICULAR PURPOSE, AND NON-INFRINGEMENT.
        </p>
        <p>
          You remain solely responsible for maintaining backups or exports of critical personal
          notes stored locally inside encrypted SQLite vaults.
        </p>
      </LegalSection>

      <LegalSection id="liability" heading="7. Limitation of Liability">
        <p>
          To the fullest extent permitted by applicable law, neither Gaurav Patil nor GPN Notes
          contributors shall be liable for any indirect, incidental, special, consequential, or
          punitive damages, including note loss or interruption arising from your use or inability
          to use the Services.
        </p>
        <p>
          In no event shall aggregate liability exceed Five United States Dollars (US $5.00) or the
          amount paid by you for the free software during the preceding twelve months, whichever is
          lesser.
        </p>
      </LegalSection>

      <LegalSection id="general" heading="8. Governing Law &amp; Contact">
        <p>
          These Terms are governed by the laws of India, with disputes subject to the exclusive
          jurisdiction of the competent courts of Maharashtra, India. If any clause is held
          unenforceable, the remaining Terms remain in full force.
        </p>
        <p>
          Questions can be sent to{" "}
          <a
            href="mailto:hello@gauravpatil.site"
            className="text-zinc-950 dark:text-zinc-50 underline underline-offset-4 hover:text-emerald-600 dark:hover:text-emerald-400"
          >
            hello@gauravpatil.site
          </a>{" "}
          or reviewed alongside our{" "}
          <AppLegalLink slug="gpn" href="/privacy">
            Privacy Policy
          </AppLegalLink>{" "}
          and{" "}
          <AppLegalLink slug="gpn" href="/aou">
            Acceptance of Use (AOU)
          </AppLegalLink>
          .
        </p>
      </LegalSection>
    </AppLegalLayout>
  );
}
