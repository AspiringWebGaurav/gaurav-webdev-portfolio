import type { Metadata } from "next";
import AppLegalLayout from "@/components/apps/AppLegalLayout";
import ScheduleMeGuideBody from "@/components/apps/ScheduleMeGuideBody";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Documentation & User Guide | ScheduleMe",
  description:
    "Official guide and architecture overview for ScheduleMe — the lightweight Windows shutdown, restart, and sleep scheduler.",
  alternates: {
    canonical: "https://sm.apps.gauravpatil.site/docs",
  },
  openGraph: {
    title: "Documentation | ScheduleMe",
    description:
      "Learn how to schedule automated power actions, configure tray integration, and use ScheduleMe on Windows.",
    url: "https://sm.apps.gauravpatil.site/docs",
    siteName: "ScheduleMe",
    locale: "en_US",
    type: "website",
  },
};

export default function ScheduleMeDocsPage() {
  return (
    <AppLegalLayout app="sm" title="Documentation & User Guide" lastUpdated="November 29, 2026">
      <ScheduleMeGuideBody />
    </AppLegalLayout>
  );
}
