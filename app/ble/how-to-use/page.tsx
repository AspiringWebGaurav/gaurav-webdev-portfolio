import type { Metadata } from "next";
import Link from "next/link";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "How to Use | BLE",
  description: "Quick start guide for BLE (Battery Lock Engine) on Windows.",
  alternates: { canonical: "https://ble.apps.gauravpatil.site/how-to-use" },
};

export default function BleHowToUsePage() {
  return (
    <main className="min-h-dvh bg-[#fafafa] dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 px-5 py-10">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/" className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline">
            ← Back to BLE
          </Link>
          <span className="text-xs text-zinc-400 font-mono">ble.apps.gauravpatil.site</span>
        </div>
        <h1 className="text-2xl font-black tracking-tight">How to Use BLE</h1>
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-4 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
          <div>
            <h2 className="font-bold text-zinc-900 dark:text-zinc-100 mb-1">1. Install &amp; Open from System Tray</h2>
            <p>Run <strong>BleSetup.exe</strong> once. BLE stays quietly in your Windows system tray—click the tray icon anytime to open the compact battery flyout.</p>
          </div>
          <div>
            <h2 className="font-bold text-zinc-900 dark:text-zinc-100 mb-1">2. Toggle Charge Lock (60% Default)</h2>
            <p>Click the lock card to enable or disable hardware charge limiting. Open Settings to pick <strong>60%</strong>, <strong>75%</strong>, <strong>80%</strong>, or a custom <strong>1–90%</strong> threshold.</p>
          </div>
          <div>
            <h2 className="font-bold text-zinc-900 dark:text-zinc-100 mb-1">3. Keep Locked After Sleep</h2>
            <p>Enable <strong>Keep locked after sleep</strong> in Settings so BLE automatically re-applies your charge cap whenever your laptop wakes up.</p>
          </div>
          <div>
            <h2 className="font-bold text-zinc-900 dark:text-zinc-100 mb-1">4. Automatic Updates</h2>
            <p>When you open the flyout and a new release is available, BLE downloads and verifies it silently, waits until you are idle, and restarts cleanly at the same screen position.</p>
          </div>
        </div>
      </div>
    </main>
  );
}
