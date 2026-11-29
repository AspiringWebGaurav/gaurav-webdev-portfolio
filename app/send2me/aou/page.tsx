import type { Metadata } from "next";
import AppLegalLayout, { AppLegalLink } from "@/components/apps/AppLegalLayout";
import { LegalSection } from "@/components/apps/AppLegalPrimitives";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Acceptance of Use (AOU) | Send2Me",
  description:
    "End User Acceptance of Use (AOU) Policy for Send2Me Windows Desktop Client v0.0.1 and send2me.eu.cc.",
  alternates: {
    canonical: "https://send2me.apps.gauravpatil.site/aou",
  },
  openGraph: {
    title: "Acceptance of Use (AOU) | Send2Me",
    description: "End User Acceptance of Use & Operational Policy for Send2Me.",
    url: "https://send2me.apps.gauravpatil.site/aou",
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
      name: "Acceptance of Use (AOU)",
      item: "https://send2me.apps.gauravpatil.site/aou",
    },
  ],
};

export default function Send2MeAouPage() {
  return (
    <AppLegalLayout app="send2me" title="Acceptance of Use (AOU)" lastUpdated="November 29, 2026">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <p className="text-zinc-900 dark:text-zinc-100 font-medium">
        Operational agreement for running Send2Me on Microsoft Windows and send2me.eu.cc.
      </p>

      <p>
        This Acceptance of Use (&ldquo;AOU&rdquo;) Policy supplements our{" "}
        <AppLegalLink slug="send2me" href="/terms">
          Terms of Use
        </AppLegalLink>{" "}
        and applies whenever you install, execute, update, or connect peers via Send2Me.
      </p>

      <LegalSection id="acceptance" heading="1. Agreement on Installation">
        <p>
          By downloading or running <code className="font-mono text-sm">Send2MeSetup.exe</code> (
          <code className="font-mono text-sm">v0.0.1</code>) or transferring via{" "}
          <code className="font-mono text-sm">send2me.eu.cc</code>, you accept these terms and our{" "}
          <AppLegalLink slug="send2me" href="/privacy">
            Privacy Policy
          </AppLegalLink>
          .
        </p>
      </LegalSection>

      <LegalSection id="system-integration" heading="2. System Tray, Live Sync &amp; Firewall Rules">
        <p>
          Send2Me operates quietly in the Windows notification tray (<code className="font-mono text-sm">S2M V0.0.1</code>)
          for immediate pairing and background folder sync while automatically deferring OTA
          restarts whenever you are actively transferring files or typing.
        </p>
      </LegalSection>

      <LegalSection id="prohibited" heading="3. Integrity Rules &amp; Prohibited Use">
        <p>You agree not to use Send2Me or its signaling/CDN endpoints to:</p>
        <ul className="list-disc pl-6 space-y-2 text-zinc-700 dark:text-zinc-300">
          <li>Abuse, flood, or launch automated denial-of-service attacks against signaling relays or GPHost endpoints.</li>
          <li>Distribute malware, ransomware, or infringing material across peer connections.</li>
          <li>Patch binaries, tamper with AES-GCM update payloads, or redistribute altered builds.</li>
        </ul>
      </LegalSection>

      <LegalSection id="contact" heading="4. Contact &amp; Inquiries">
        <p>
          For questions regarding acceptable use or desktop security, contact{" "}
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
