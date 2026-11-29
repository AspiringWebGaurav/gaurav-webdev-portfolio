import type { Metadata } from "next";
import AppLegalLayout, { AppLegalLink } from "@/components/apps/AppLegalLayout";
import { LegalSection, LegalHashBox } from "@/components/apps/AppLegalPrimitives";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Terms of Use | ScheduleMe",
  description:
    "Terms of Use governing ScheduleMe Desktop Client (v0.0.1 Base Foundation), local Windows power scheduling, and dynamic OTA updates.",
  alternates: {
    canonical: "https://sm.apps.gauravpatil.site/terms",
  },
  openGraph: {
    title: "Terms of Use | ScheduleMe",
    description:
      "Terms of Use for ScheduleMe for Windows, automated shutdown/restart/sleep scheduling, and dynamic updates.",
    url: "https://sm.apps.gauravpatil.site/terms",
    siteName: "ScheduleMe",
  },
};

const SM_SHA256 =
  "fd7c76f7c49f0b4b64383c4cbc1448e8f620280f4a602a2c0620fa8ce24adc91";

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
      name: "Terms of Use",
      item: "https://sm.apps.gauravpatil.site/terms",
    },
  ],
};

export default function ScheduleMeTermsPage() {
  return (
    <AppLegalLayout app="sm" title="Terms of Use" lastUpdated="November 29, 2026">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <p className="text-zinc-900 dark:text-zinc-100 font-medium">
        Thank you for using ScheduleMe!
      </p>

      <p>
        These Terms of Use apply to your use of ScheduleMe for Microsoft Windows (Desktop
        Foundation <code className="font-mono text-sm">v0.0.1</code>), system tray standby
        services, and dynamic edge update delivery (collectively, &ldquo;Services&rdquo;). These
        Terms form an agreement between you and ScheduleMe (maintained by Gaurav Patil). By
        downloading, installing, or using our Services, you agree to these Terms.
      </p>

      <LegalSection id="services" heading="1. Using Our Services">
        <p>
          <strong>What we provide.</strong> ScheduleMe is a lightweight, client-side Windows power
          scheduler built with Rust and Tauri. The software enables scheduled shutdown, restart,
          and sleep actions using native Win32 waitable timers with zero background CPU polling.
        </p>
        <p>
          <strong>System requirements.</strong> You are responsible for ensuring your workstation
          runs Microsoft Windows 10/11 (64-bit) and saving important documents before armed power
          timers execute.
        </p>
        <p>
          <strong>No kernel hooks.</strong> ScheduleMe operates strictly within documented Win32
          user-mode APIs and does not install kernel-mode drivers or modify unrelated OS services.
        </p>
      </LegalSection>

      <LegalSection id="local-execution" heading="2. Local Execution &amp; Control">
        <p>
          <strong>100% local scheduling.</strong> All countdown timers, quick presets, execution
          history, and settings are stored and triggered strictly on your local computer. Zero
          schedules or machine activity records are uploaded to external servers.
        </p>
        <p>
          <strong>User cancellation.</strong> You can disarm or cancel any scheduled action at any
          time before execution from the main console or system tray icon.
        </p>
      </LegalSection>

      <LegalSection id="acceptable-use" heading="3. Permitted Use &amp; Code of Conduct">
        <p>
          We provide ScheduleMe to help automate everyday workstation power management cleanly. You
          agree not to misuse the application or its distribution infrastructure. You must not:
        </p>
        <ul className="list-disc pl-6 space-y-2 text-zinc-700 dark:text-zinc-300">
          <li>
            Disrupt, overload, flood, or launch denial-of-service attacks against GPHost or
            Cloudflare R2 dynamic update endpoints.
          </li>
          <li>
            Spoof release manifests, forge cryptographic signatures, or redistribute altered binaries
            carrying official ScheduleMe branding.
          </li>
          <li>
            Deploy ScheduleMe on safety-critical servers, medical life-support equipment, aviation
            systems, or mission-critical hardware where unexpected shutdown or sleep could cause
            harm.
          </li>
        </ul>
        <p>
          <strong>Installer verification.</strong> The official Windows setup package (
          <code className="font-mono text-sm">SmSetup.exe</code>,{" "}
          <code className="font-mono text-sm">v0.0.1</code>) is distributed strictly via{" "}
          <code className="font-mono text-sm">https://sm.apps.gauravpatil.site</code> and{" "}
          <code className="font-mono text-sm">https://gphost.eu.cc</code> with verified SHA-256
          digest:
        </p>
        <LegalHashBox hash={SM_SHA256} />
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
          <strong>Open source license.</strong> ScheduleMe is distributed free of charge under the
          MIT License, subject to preserving copyright and permission notices across modified
          source distributions.
        </p>
        <p>
          <strong>Silent binary handoffs.</strong> Once base release{" "}
          <code className="font-mono text-sm">v0.0.1</code> is installed, ScheduleMe checks for
          updates quietly, verifies AES-256-GCM / Windows PE headers in memory, defers restarts
          while you are actively typing, swaps binaries atomically via NTFS, and rolls back
          automatically if a probationary boot fails.
        </p>
      </LegalSection>

      <LegalSection id="disclaimers" heading="6. Disclaimers &amp; Unsaved Work">
        <p>
          THE SOFTWARE IS PROVIDED &ldquo;AS IS&rdquo;, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
          IMPLIED, INCLUDING BUT NOT LIMITED TO WARRANTIES OF MERCHANTABILITY, FITNESS FOR A
          PARTICULAR PURPOSE, AND NON-INFRINGEMENT.
        </p>
        <p>
          Scheduled Shutdown, Restart, and Sleep operations instruct Windows to close active user
          sessions. You remain solely responsible for saving documents and open work prior to
          armed timer completion.
        </p>
      </LegalSection>

      <LegalSection id="liability" heading="7. Limitation of Liability">
        <p>
          To the fullest extent permitted by applicable law, neither Gaurav Patil nor ScheduleMe
          contributors shall be liable for any indirect, incidental, special, consequential, or
          punitive damages, including unsaved work loss or business interruption arising from
          scheduled power actions.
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
          <AppLegalLink slug="sm" href="/privacy">
            Privacy Policy
          </AppLegalLink>{" "}
          and{" "}
          <AppLegalLink slug="sm" href="/aou">
            Acceptance of Use (AOU)
          </AppLegalLink>
          .
        </p>
      </LegalSection>
    </AppLegalLayout>
  );
}
