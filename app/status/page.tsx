import type { Metadata } from "next";
import { getStatusData } from "@/lib/public-data/getStatusData";
import { LivePortfolioSync } from "@/components/portfolio/LivePortfolioSync";
import { StatusPageClient } from "@/components/status/StatusPageClient";

export const revalidate = 86400; // 24-hour Hobby-safe ISR; revalidated on-demand via admin status actions

export const metadata: Metadata = {
  title: "System Status",
  description:
    "Live operational status, 90-day uptime telemetry, and incident history for Gaurav Patil's portfolio, portals, desktop ecosystem, and backend services.",
  alternates: {
    canonical: "https://gauravpatil.site/status",
  },
  openGraph: {
    title: "System Status | Gaurav Patil",
    description:
      "Operational status, 90-day uptime history, and incident timeline across web portals, desktop OTA pipelines, and cloud infrastructure.",
    url: "https://gauravpatil.site/status",
    siteName: "Gaurav Portfolio",
    type: "website",
  },
};

export default async function StatusPage() {
  const statusData = await getStatusData();
  const referenceDateIso = new Date().toISOString();

  return (
    <>
      <LivePortfolioSync />
      <StatusPageClient initialData={statusData} referenceDateIso={referenceDateIso} />
    </>
  );
}
