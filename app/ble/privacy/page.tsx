import type { Metadata } from "next";
import Link from "next/link";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Privacy Guarantee | BLE",
  description: "Local-first privacy policy for BLE (Battery Lock Engine) for Windows.",
  alternates: { canonical: "https://ble.apps.gauravpatil.site/privacy" },
};

export default function BlePrivacyPage() {
  return (
    <main className="min-h-dvh bg-[#fafafa] dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 px-5 py-10">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/" className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline">
            ← Back to BLE
          </Link>
          <span className="text-xs text-zinc-400 font-mono">ble.apps.gauravpatil.site</span>
        </div>
        <h1 className="text-2xl font-black tracking-tight">Privacy Guarantee</h1>
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-4 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
          <div>
            <h2 className="font-bold text-zinc-900 dark:text-zinc-100 mb-1">1. Local-First Operation</h2>
            <p>BLE runs locally on your PC. Your battery readings, charge limits, and preferences stay on your device and are never uploaded.</p>
          </div>
          <div>
            <h2 className="font-bold text-zinc-900 dark:text-zinc-100 mb-1">2. Zero Telemetry &amp; Zero Ads</h2>
            <p>No usage analytics, no ad networks, no background tracking, and no personal file access of any kind.</p>
          </div>
          <div>
            <h2 className="font-bold text-zinc-900 dark:text-zinc-100 mb-1">3. Quiet Update Checks</h2>
            <p>Automatic update checks run only when you open the app UI and fetch official verified releases over HTTPS without sending personal data.</p>
          </div>
          <div>
            <h2 className="font-bold text-zinc-900 dark:text-zinc-100 mb-1">4. Full User Control</h2>
            <p>You can clear all locally saved preferences at any time using Reset settings inside BLE.</p>
          </div>
        </div>
      </div>
    </main>
  );
}
