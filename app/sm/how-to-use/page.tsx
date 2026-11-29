import type { Metadata } from "next";
import AppLegalLayout from "@/components/apps/AppLegalLayout";
import ScheduleMeGuideBody from "@/components/apps/ScheduleMeGuideBody";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "How to Use & Manual | ScheduleMe",
  description:
    "Clean operational guide for ScheduleMe v0.0.1: installation, SHA-256 verification, shutdown/restart/sleep timers, system tray controls, and silent OTA updates.",
  alternates: {
    canonical: "https://sm.apps.gauravpatil.site/how-to-use",
  },
  openGraph: {
    title: "How to Use & Manual | ScheduleMe",
    description: "Get started with ScheduleMe for Windows. Fast, quiet power scheduling.",
    url: "https://sm.apps.gauravpatil.site/how-to-use",
    siteName: "ScheduleMe",
  },
};

const breadcrumbJsonLd = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "ScheduleMe",
      item: "https://sm.apps.gauravpatil.site",
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "How to Use",
      item: "https://sm.apps.gauravpatil.site/how-to-use",
    },
  ],
};

export default function ScheduleMeHowToUsePage() {
  return (
    <AppLegalLayout app="sm" title="How to Use ScheduleMe" lastUpdated="November 29, 2026">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <ScheduleMeGuideBody />
    </AppLegalLayout>
  );
}
