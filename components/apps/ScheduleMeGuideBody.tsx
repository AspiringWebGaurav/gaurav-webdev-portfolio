import React from "react";
import { AppLegalLink } from "@/components/apps/AppLegalLayout";
import { LegalSection, LegalHashBox } from "@/components/apps/AppLegalPrimitives";

const SM_SHA256 =
  "FD7C76F7C49F0B4B64383C4CBC1448E8F620280F4A602A2C0620FA8CE24ADC91";

export default function ScheduleMeGuideBody() {
  return (
    <>
      <p className="text-zinc-900 dark:text-zinc-100 font-medium">
        Lightweight automated shutdown, restart, and sleep scheduling for Windows.
      </p>

      <p>
        ScheduleMe runs quietly in your notification tray and uses native Win32 waitable timers (
        <code className="font-mono text-sm">CreateWaitableTimer</code>) instead of polling loops,
        so your workstation consumes near-zero CPU while waiting for a scheduled power event.
      </p>

      <LegalSection id="installation" heading="1. System Requirements &amp; Setup">
        <p>
          <strong>Requirements.</strong> Windows 10 or Windows 11 (64-bit / x64). Installs cleanly
          into your local user profile with silent tray startup support.
        </p>
        <p>
          <strong>Installing v0.0.1.</strong> Download{" "}
          <code className="font-mono text-sm">SmSetup.exe</code> (~6.02 MB) from the{" "}
          <AppLegalLink slug="sm" href="/">
            ScheduleMe download page
          </AppLegalLink>{" "}
          and launch the installer. If Windows SmartScreen prompts on a fresh base installer, click{" "}
          <strong>More info</strong> &rarr; <strong>Run anyway</strong>.
        </p>
        <p>
          <strong>SHA-256 verification.</strong> Verify installer integrity in PowerShell with{" "}
          <code className="font-mono text-sm">Get-FileHash SmSetup.exe -Algorithm SHA256</code>:
        </p>
        <LegalHashBox hash={SM_SHA256} />
      </LegalSection>

      <LegalSection id="workflow" heading="2. Supported Actions &amp; Presets">
        <ul className="list-disc pl-6 space-y-2 text-zinc-700 dark:text-zinc-300">
          <li>
            <strong>Power actions:</strong> Schedule a clean Windows <strong>Shutdown</strong>,{" "}
            <strong>Restart</strong>, or <strong>Sleep / Standby</strong> action, or disarm any
            active timer instantly via <strong>Abort / Cancel</strong>.
          </li>
          <li>
            <strong>Quick presets:</strong> Single-click duration chips for{" "}
            <strong>15m</strong>, <strong>30m</strong>, <strong>45m</strong>, <strong>1h</strong>,
            and <strong>2h</strong>.
          </li>
          <li>
            <strong>Exact clock or custom timers:</strong> Specify an exact target time (e.g.{" "}
            <code className="font-mono text-sm">02:30 AM</code>) or any custom hours/minutes
            countdown.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="dynamic-ota" heading="3. Silent Dynamic OTA Updates">
        <p>
          Once <code className="font-mono text-sm">v0.0.1</code> is installed, ScheduleMe checks
          anonymously for new releases, validates AES-256-GCM / Windows PE headers in memory, waits
          in <code className="font-mono text-sm">QUEUED</code> mode while you interact with the app,
          swaps the binary atomically via NTFS, and automatically rolls back if a probationary boot
          does not stabilize.
        </p>
      </LegalSection>

      <LegalSection id="tray-tips" heading="4. Notification Tray &amp; Safety">
        <p>
          <strong>Silent tray standby.</strong> Closing the window minimizes ScheduleMe to the
          system tray with a dynamic hover label showing its running version and active countdown.
        </p>
        <p>
          <strong>Save open work.</strong> Before leaving a timer armed for Shutdown or Restart, save
          open documents or unsaved edits so no work is interrupted when Windows begins shutting down.
        </p>
        <p>
          For licensing and usage details, read the{" "}
          <AppLegalLink slug="sm" href="/terms">
            Terms of Use
          </AppLegalLink>
          ,{" "}
          <AppLegalLink slug="sm" href="/privacy">
            Privacy Policy
          </AppLegalLink>
          , and{" "}
          <AppLegalLink slug="sm" href="/aou">
            Acceptance of Use (AOU)
          </AppLegalLink>
          .
        </p>
      </LegalSection>
    </>
  );
}
