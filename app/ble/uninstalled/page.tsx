import type { Metadata } from "next";
import Link from "next/link";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Uninstalled | BLE",
  description: "BLE (Battery Lock Engine) has been uninstalled cleanly.",
  alternates: { canonical: "https://ble.apps.gauravpatil.site/uninstalled" },
};

export default function BleUninstalledPage() {
  return (
    <main className="min-h-dvh bg-[#fafafa] dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 px-5 py-10 flex items-center justify-center">
      <div className="max-w-md w-full rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 text-center space-y-4">
        <h1 className="text-xl font-black tracking-tight">BLE Uninstalled Cleanly</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          BLE has been removed from your Windows system. You can reinstall anytime from the official page.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors"
        >
          Return to BLE
        </Link>
      </div>
    </main>
  );
}
