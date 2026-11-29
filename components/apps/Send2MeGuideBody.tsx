import React from "react";
import { AppLegalLink } from "@/components/apps/AppLegalLayout";
import { LegalSection, LegalHashBox } from "@/components/apps/AppLegalPrimitives";

const SEND2ME_SHA256 =
  "80E56AD7290DAD0563CDE843D035488C56CEBAE4F32DD651DA3AD22C2E296148";

export default function Send2MeGuideBody() {
  return (
    <>
      <p className="text-zinc-900 dark:text-zinc-100 font-medium">
        Direct peer-to-peer file transfers up to 10GB and live folder synchronization for Windows.
      </p>

      <p>
        Send2Me connects devices directly using Rust, Iroh QUIC transport, and standard WebRTC data
        channels. Transfers stream directly peer-to-peer with zero cloud disk storage, while browser
        peers can connect seamlessly via{" "}
        <a
          href="https://send2me.eu.cc"
          target="_blank"
          rel="noopener noreferrer"
          className="text-zinc-950 dark:text-zinc-50 underline underline-offset-4 hover:text-indigo-600 dark:hover:text-indigo-400"
        >
          send2me.eu.cc
        </a>
        .
      </p>

      <LegalSection id="installation" heading="1. System Requirements &amp; Setup">
        <p>
          <strong>Requirements.</strong> Windows 10 or Windows 11 (64-bit / x64). Ready immediately
          upon launch without accounts, logins, or cloud subscriptions.
        </p>
        <p>
          <strong>Installing v0.0.1.</strong> Download{" "}
          <code className="font-mono text-sm">Send2MeSetup.exe</code> (~33.05 MB) from the{" "}
          <AppLegalLink slug="send2me" href="/">
            Send2Me download portal
          </AppLegalLink>{" "}
          and run the installer. If Windows SmartScreen prompts on a fresh release, select{" "}
          <strong>More info</strong> &rarr; <strong>Run anyway</strong>.
        </p>
        <p>
          <strong>SHA-256 verification.</strong> Verify installer authenticity in PowerShell with{" "}
          <code className="font-mono text-sm">
            Get-FileHash Send2MeSetup.exe -Algorithm SHA256
          </code>
          :
        </p>
        <LegalHashBox hash={SEND2ME_SHA256} />
      </LegalSection>

      <LegalSection id="workflow" heading="2. Core Transfer &amp; Live Sync Workflow">
        <ul className="list-disc pl-6 space-y-2 text-zinc-700 dark:text-zinc-300">
          <li>
            <strong>4-digit ephemeral pairing:</strong> Share your temporary room code with a
            trusted peer to establish an encrypted peer-to-peer tunnel.
          </li>
          <li>
            <strong>Cross-platform web interop:</strong> Transfer files between the Windows desktop
            client and mobile or desktop browsers directly through{" "}
            <a
              href="https://send2me.eu.cc"
              target="_blank"
              rel="noopener noreferrer"
              className="text-zinc-950 dark:text-zinc-50 underline underline-offset-4 hover:text-indigo-600 dark:hover:text-indigo-400"
            >
              send2me.eu.cc
            </a>
            .
          </li>
          <li>
            <strong>Live folder synchronization:</strong> Mirror local directories across paired
            workstations with automatic change detection and resumable delta transfers.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="dynamic-ota" heading="3. Silent Dynamic OTA Updates">
        <p>
          Once <code className="font-mono text-sm">v0.0.1</code> is installed, Send2Me checks
          anonymously for new releases, decrypts and validates Windows PE payloads via hardware
          CNG <code className="font-mono text-sm">BCryptDecrypt</code>, waits while active
          transfers or user input are running, applies atomic NTFS binary swaps cleanly with zero
          blank flashes, and supports automated probationary rollback protection.
        </p>
      </LegalSection>

      <LegalSection id="tray-tips" heading="4. Tray Integration &amp; Legal Policies">
        <p>
          <strong>Notification tray presence.</strong> Closing the window keeps Send2Me running
          quietly in your system tray with a live version label (
          <code className="font-mono text-sm">S2M V0.0.1</code>) for instant window restoration.
        </p>
        <p>
          For licensing, data handling, and usage boundaries, read the{" "}
          <AppLegalLink slug="send2me" href="/terms">
            Terms of Use
          </AppLegalLink>
          ,{" "}
          <AppLegalLink slug="send2me" href="/privacy">
            Privacy Policy
          </AppLegalLink>
          , and{" "}
          <AppLegalLink slug="send2me" href="/aou">
            Acceptance of Use (AOU)
          </AppLegalLink>
          .
        </p>
      </LegalSection>
    </>
  );
}
