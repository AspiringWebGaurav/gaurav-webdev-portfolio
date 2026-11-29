import type { Metadata } from "next";
import AppLegalLayout, { AppLegalLink } from "@/components/apps/AppLegalLayout";
import { LegalSection, LegalHashBox } from "@/components/apps/AppLegalPrimitives";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Terms of Use | Send2Me",
  description:
    "Terms of Use governing Send2Me Desktop Client (v0.0.1 Base Foundation), direct peer-to-peer transfers, send2me.eu.cc, and dynamic OTA updates.",
  alternates: {
    canonical: "https://send2me.apps.gauravpatil.site/terms",
  },
  openGraph: {
    title: "Terms of Use | Send2Me",
    description:
      "Terms of Use for Send2Me for Windows, live folder synchronization, and dynamic binary updates.",
    url: "https://send2me.apps.gauravpatil.site/terms",
    siteName: "Send2Me",
  },
};

const SEND2ME_SHA256 =
  "80e56ad7290dad0563cde843d035488c56cebae4f32dd651da3ad22c2e296148";

const breadcrumbJsonLd = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "Send2Me",
      item: "https://send2me.apps.gauravpatil.site",
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "Terms of Use",
      item: "https://send2me.apps.gauravpatil.site/terms",
    },
  ],
};

export default function Send2MeTermsPage() {
  return (
    <AppLegalLayout app="send2me" title="Terms of Use" lastUpdated="November 29, 2026">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <p className="text-zinc-900 dark:text-zinc-100 font-medium">
        Thank you for using Send2Me!
      </p>

      <p>
        These Terms of Use apply to your use of Send2Me for Microsoft Windows (Desktop Foundation{" "}
        <code className="font-mono text-sm">v0.0.1</code>), the companion web interface at{" "}
        <code className="font-mono text-sm">https://send2me.eu.cc</code>, system tray standby
        services, and dynamic edge update delivery (collectively, &ldquo;Services&rdquo;). These
        Terms form a binding agreement between you and Send2Me (maintained by Gaurav Patil). By
        downloading, installing, or using our Services, you agree to these Terms.
      </p>

      <LegalSection id="services" heading="1. Using Our Services">
        <p>
          <strong>What we provide.</strong> Send2Me is a direct peer-to-peer file transfer and live
          folder synchronization utility built with Rust, Tauri, Iroh QUIC transport, and WebRTC.
          Files move directly from sender device to receiver device with zero server disk persistence.
        </p>
        <p>
          <strong>System requirements.</strong> You are responsible for running a compatible
          Microsoft Windows 10/11 (64-bit) system or modern web browser and maintaining appropriate
          backups of important local directories prior to enabling live folder synchronization.
        </p>
        <p>
          <strong>No kernel hooks.</strong> Send2Me operates strictly within documented Windows
          user-mode APIs and does not install kernel-mode drivers or third-party adware.
        </p>
      </LegalSection>

      <LegalSection id="responsibility" heading="2. User Responsibility &amp; Data Ownership">
        <p>
          <strong>100% direct ownership.</strong> You retain full ownership and legal
          responsibility for all files, directories, and messages shared across peer connections.
          Send2Me does not host, review, moderate, or store user files on cloud storage buckets.
        </p>
        <p>
          <strong>Peer verification.</strong> Only share temporary pairing codes with trusted peers.
          You remain responsible for verifying files received from other devices before execution.
        </p>
      </LegalSection>

      <LegalSection id="acceptable-use" heading="3. Permitted Use &amp; Installer Verification">
        <p>
          You agree to use Send2Me lawfully and responsibly. You must not transmit malware,
          pirated media, illegal content, or abuse signaling or GPHost distribution endpoints.
        </p>
        <p>
          <strong>Installer verification.</strong> The official Windows setup package (
          <code className="font-mono text-sm">Send2MeSetup.exe</code>,{" "}
          <code className="font-mono text-sm">v0.0.1</code>) is distributed strictly via{" "}
          <code className="font-mono text-sm">https://send2me.apps.gauravpatil.site</code>,{" "}
          <code className="font-mono text-sm">https://send2me.eu.cc</code>, and{" "}
          <code className="font-mono text-sm">https://gphost.eu.cc</code> with verified SHA-256
          digest:
        </p>
        <LegalHashBox hash={SEND2ME_SHA256} />
      </LegalSection>

      <LegalSection
        id="anti-tampering"
        heading="4. Software Integrity &amp; Hardware Ban Enforcement"
        tone="red"
      >
        <p>
          <strong>Protection against tampering.</strong> Unauthorized binary patching, memory
          injection, DLL hijacking, reverse-engineering cracking, or bypassing cryptographic update
          verification is strictly prohibited on official releases.
        </p>
        <p>
          <strong>Ecosystem enforcement.</strong> Tampering with cryptographic container checks
          triggers automatic local rollback quarantine and may result in permanent hardware-level bans
          across official Gaurav Patil ecosystem services.
        </p>
      </LegalSection>

      <LegalSection id="updates-license" heading="5. Software License &amp; Dynamic Updates">
        <p>
          <strong>Open source license.</strong> Send2Me is distributed free of charge under the MIT
          License, subject to compliance with copyright and notice terms. Read our{" "}
          <AppLegalLink slug="send2me" href="/privacy">
            Privacy Policy
          </AppLegalLink>{" "}
          and{" "}
          <AppLegalLink slug="send2me" href="/aou">
            Acceptance of Use (AOU)
          </AppLegalLink>{" "}
          for complete operational details.
        </p>
        <p>
          <strong>Silent binary updates.</strong> Updates are decrypted in memory via Windows CNG
          AES-GCM and verified against Windows PE headers before atomic NTFS replacement, deferring
          any restart while transfers or typing are active.
        </p>
      </LegalSection>
    </AppLegalLayout>
  );
}
