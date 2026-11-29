import React from "react";
import { AppLegalLink } from "@/components/apps/AppLegalLayout";
import { LegalSection, LegalHashBox } from "@/components/apps/AppLegalPrimitives";

const GPN_SHA256 =
  "40501891BD8FAB6F41AF402D4B244D98A32489AAF7102A93417013F9B6A7BA02";

export default function GpnGuideBody() {
  return (
    <>
      <p className="text-zinc-900 dark:text-zinc-100 font-medium">
        Private, local-first notes and zero-latency workspace for Windows.
      </p>

      <p>
        GPN Notes for Windows stores your notebooks in a local SQLite database with native
        Windows DPAPI protection so every note loads instantaneously offline, while optionally
        supporting encrypted cloud synchronization and real-time Yjs collaborative sessions via{" "}
        <a
          href="https://gpnotes.eu.cc"
          target="_blank"
          rel="noopener noreferrer"
          className="text-zinc-950 dark:text-zinc-50 underline underline-offset-4 hover:text-emerald-600 dark:hover:text-emerald-400"
        >
          gpnotes.eu.cc
        </a>
        .
      </p>

      <LegalSection id="installation" heading="1. System Requirements &amp; Setup">
        <p>
          <strong>Requirements.</strong> Windows 10 or Windows 11 (64-bit / x64). Operates offline
          immediately on first launch without requiring account registration.
        </p>
        <p>
          <strong>Installing v0.0.1.</strong> Download{" "}
          <code className="font-mono text-sm">GpnSetup.exe</code> (~10.51 MB) from the{" "}
          <AppLegalLink slug="gpn" href="/">
            GPN Notes download page
          </AppLegalLink>{" "}
          and run the installer. If Windows SmartScreen appears on a new base release, click{" "}
          <strong>More info</strong> &rarr; <strong>Run anyway</strong>.
        </p>
        <p>
          <strong>SHA-256 verification.</strong> Verify installer integrity in PowerShell with{" "}
          <code className="font-mono text-sm">Get-FileHash GpnSetup.exe -Algorithm SHA256</code>:
        </p>
        <LegalHashBox hash={GPN_SHA256} />
      </LegalSection>

      <LegalSection id="workflow" heading="2. Core Workspace Features">
        <ul className="list-disc pl-6 space-y-2 text-zinc-700 dark:text-zinc-300">
          <li>
            <strong>Offline-first SQLite storage:</strong> Rich formatted notes, full-text FTS5
            search, trash/archive management, and local vault backups stay available even with
            zero internet access.
          </li>
          <li>
            <strong>Optional cloud sync &amp; web handoff:</strong> Sign in when you choose to
            sync across your devices and open your workspace in browsers at{" "}
            <code className="font-mono text-sm">gpnotes.eu.cc</code>.
          </li>
          <li>
            <strong>Real-time Yjs collaboration:</strong> Peer-synced collaborative editing rooms
            with deterministic CRDT conflict resolution.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="dynamic-ota" heading="3. Silent Dynamic OTA Updates">
        <p>
          Once <code className="font-mono text-sm">v0.0.1</code> is installed, GPN Notes checks
          anonymously for new desktop builds, verifies Minisign Ed25519 signatures and Windows PE
          headers in memory, defers restart while you are actively typing in a note, performs an
          atomic NTFS binary swap, and rolls back automatically if a probationary boot fails.
        </p>
      </LegalSection>

      <LegalSection id="tray-tips" heading="4. Tray Standby &amp; Legal Policies">
        <p>
          <strong>Instant tray launch.</strong> Closing the window keeps GPN Notes warm in your
          notification tray with a dynamic version indicator (<code className="font-mono text-sm">gpn v0.0.1</code>)
          for instant recall.
        </p>
        <p>
          For licensing, data handling, and usage boundaries, read the{" "}
          <AppLegalLink slug="gpn" href="/terms">
            Terms of Use
          </AppLegalLink>
          ,{" "}
          <AppLegalLink slug="gpn" href="/privacy">
            Privacy Policy
          </AppLegalLink>
          , and{" "}
          <AppLegalLink slug="gpn" href="/aou">
            Acceptance of Use (AOU)
          </AppLegalLink>
          .
        </p>
      </LegalSection>
    </>
  );
}
