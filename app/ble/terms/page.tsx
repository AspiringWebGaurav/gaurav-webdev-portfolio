import type { Metadata } from "next";
import Link from "next/link";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Terms of Use | BLE",
  description: "Terms of Use & Liability Disclaimer for BLE (Battery Lock Engine) for Windows.",
  alternates: { canonical: "https://ble.apps.gauravpatil.site/terms" },
};

export default function BleTermsPage() {
  return (
    <main className="min-h-dvh bg-[#fafafa] dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 px-5 py-10">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/" className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline">
            ← Back to BLE
          </Link>
          <span className="text-xs text-zinc-400 font-mono">ble.apps.gauravpatil.site</span>
        </div>
        <h1 className="text-2xl font-black tracking-tight">Terms of Use &amp; Liability Disclaimer</h1>
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-4 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
          <div>
            <h2 className="font-bold text-zinc-900 dark:text-zinc-100 mb-1">1. &ldquo;AS IS&rdquo; Utility</h2>
            <p>BLE (Battery Lock Engine) is built by <strong>Gaurav Patil</strong> (&ldquo;By Dev, For Dev&rdquo;) and is provided strictly <strong>&ldquo;AS IS&rdquo;</strong> without warranties of any kind.</p>
          </div>
          <div>
            <h2 className="font-bold text-zinc-900 dark:text-zinc-100 mb-1">2. Battery &amp; Power Control</h2>
            <p>BLE interacts with your laptop&apos;s built-in battery controller and Windows power settings. By using BLE, you agree that Gaurav Patil is not responsible or liable for any battery wear, system behavior, hardware issue, or data loss.</p>
          </div>
          <div>
            <h2 className="font-bold text-zinc-900 dark:text-zinc-100 mb-1">3. Automatic Updates</h2>
            <p>BLE automatically checks for official updates when opened, waits until you are idle before restarting, and restores the previous working version if an update fails to start cleanly.</p>
          </div>
          <div>
            <h2 className="font-bold text-zinc-900 dark:text-zinc-100 mb-1">4. Permitted Scope</h2>
            <p>Licensed for personal and authorized Windows laptops. Please verify your charge-limit settings before unplugging for travel.</p>
          </div>
        </div>
      </div>
    </main>
  );
}
