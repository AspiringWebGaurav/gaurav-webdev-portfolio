import type { Metadata } from "next";
import Link from "next/link";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Acceptable Use (AOU) | BLE",
  description: "Acceptable Use & Device ID Policy for BLE (Battery Lock Engine).",
  alternates: { canonical: "https://ble.apps.gauravpatil.site/aou" },
};

export default function BleAouPage() {
  return (
    <main className="min-h-dvh bg-[#fafafa] dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 px-5 py-10">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/" className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline">
            ← Back to BLE
          </Link>
          <span className="text-xs text-zinc-400 font-mono">ble.apps.gauravpatil.site</span>
        </div>
        <h1 className="text-2xl font-black tracking-tight">Acceptable Use (AOU) &amp; Device ID Policy</h1>
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-4 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
          <div>
            <h2 className="font-bold text-zinc-900 dark:text-zinc-100 mb-1">1. Authorized Usage</h2>
            <p>You may use BLE freely on your personal or authorized Windows laptops to manage battery charge limits and view battery health.</p>
          </div>
          <div>
            <h2 className="font-bold text-zinc-900 dark:text-zinc-100 mb-1">2. Official Releases Only</h2>
            <p>Only official verified releases and automatic updates from the publisher are supported. Tampered or unofficial copies are not permitted.</p>
          </div>
          <div>
            <h2 className="font-bold text-zinc-900 dark:text-zinc-100 mb-1">3. Anti-Tampering Rules</h2>
            <p>Modifying application files, bypassing security checks, spoofing Device IDs, or redistributing altered builds is strictly prohibited.</p>
          </div>
          <div>
            <h2 className="font-bold text-zinc-900 dark:text-zinc-100 mb-1">4. Device ID Enforcement</h2>
            <p>Tampering violations trigger a permanent Device ID ban blocking application access and future updates.</p>
          </div>
        </div>
      </div>
    </main>
  );
}
