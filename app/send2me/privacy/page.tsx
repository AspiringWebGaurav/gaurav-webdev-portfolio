import type { Metadata } from "next";
import AppLegalLayout from "@/components/apps/AppLegalLayout";
import { LegalSection } from "@/components/apps/AppLegalPrimitives";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Privacy Policy | Send2Me",
  description:
    "Privacy Policy for Send2Me Windows Desktop Client and send2me.eu.cc: zero cloud storage, direct encrypted P2P streams, and anonymous OTA checks.",
  alternates: {
    canonical: "https://send2me.apps.gauravpatil.site/privacy",
  },
  openGraph: {
    title: "Privacy Policy | Send2Me",
    description:
      "Send2Me streams files directly peer-to-peer with zero cloud storage, zero tracking analytics, and anonymous binary updates.",
    url: "https://send2me.apps.gauravpatil.site/privacy",
    siteName: "Send2Me",
  },
};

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
      name: "Privacy Policy",
      item: "https://send2me.apps.gauravpatil.site/privacy",
    },
  ],
};

export default function Send2MePrivacyPage() {
  return (
    <AppLegalLayout app="send2me" title="Privacy Policy" lastUpdated="November 29, 2026">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <p className="text-zinc-900 dark:text-zinc-100 font-medium">
        Your privacy and direct peer control come first.
      </p>

      <p>
        This Privacy Policy explains how Send2Me operates on Microsoft Windows and{" "}
        <code className="font-mono text-sm">https://send2me.eu.cc</code> under a strict
        zero-cloud-storage architecture.
      </p>

      <LegalSection id="zero-storage" heading="1. Information We Do Not Collect">
        <p>
          Send2Me does not bundle advertising SDKs, behavioral profiling, or cloud transfer logging.
          Specifically:
        </p>
        <ul className="list-disc pl-6 space-y-2 text-zinc-700 dark:text-zinc-300">
          <li>We never store, index, read, or inspect transferred files on any central server.</li>
          <li>
            No account creation, phone number, email address, or sign-up is required to transfer
            files or sync local directories.
          </li>
          <li>
            Trusted peer pairing records and transfer history remain stored locally on your machine
            unless explicitly removed during uninstallation.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="p2p-encryption" heading="2. Direct Encrypted Transport">
        <p>
          <strong>Desktop P2P &amp; WebRTC.</strong> Desktop transfers stream over mutually
          authenticated Iroh QUIC encrypted streams and WebRTC DTLS channels between paired peers.
          Ephemeral session tokens and signaling payloads automatically expire upon session teardown.
        </p>
      </LegalSection>

      <LegalSection id="ota-checks" heading="3. Anonymous OTA Update Requests">
        <p>
          To check for desktop updates, Send2Me sends a minimal anonymous HTTPS request to{" "}
          <code className="font-mono text-sm">
            https://gphost.eu.cc/api/v1/releases/send2me/latest
          </code>
          . No file contents, transfer history, or personal directory listings are included.
        </p>
      </LegalSection>

      <LegalSection id="local-footprint" heading="4. Local State &amp; Clean Uninstallation">
        <p>
          Local application settings, pairing state, and transfer logs are stored strictly inside{" "}
          <code className="font-mono text-sm">%APPDATA%\send2me</code>. Running{" "}
          <code className="font-mono text-sm">uninstall.exe</code> closes running processes cleanly
          with zero browser redirect popups and lets you optionally wipe local data.
        </p>
      </LegalSection>

      <LegalSection id="contact" heading="5. Security Disclosures &amp; Contact">
        <p>
          For privacy questions or security reports, contact{" "}
          <a
            href="mailto:hello@gauravpatil.site"
            className="text-zinc-950 dark:text-zinc-50 underline underline-offset-4 hover:text-indigo-600 dark:hover:text-indigo-400"
          >
            hello@gauravpatil.site
          </a>
          .
        </p>
      </LegalSection>
    </AppLegalLayout>
  );
}
