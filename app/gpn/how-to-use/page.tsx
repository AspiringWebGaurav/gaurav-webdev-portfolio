import type { Metadata } from "next";
import AppLegalLayout from "@/components/apps/AppLegalLayout";
import GpnGuideBody from "@/components/apps/GpnGuideBody";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "How to Use & Manual | GPN Notes",
  description:
    "Clean operational guide for GPN Notes Windows Desktop Client v0.0.1: installation, SHA-256 verification, offline SQLite vault, cloud sync, and silent OTA updates.",
  alternates: {
    canonical: "https://gpn.apps.gauravpatil.site/how-to-use",
  },
  openGraph: {
    title: "How to Use & Manual | GPN Notes",
    description: "Get started with GPN Notes for Windows. Private local-first notes workspace.",
    url: "https://gpn.apps.gauravpatil.site/how-to-use",
    siteName: "GPN Notes",
  },
};

const breadcrumbJsonLd = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "GPN Notes",
      item: "https://gpn.apps.gauravpatil.site",
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "How to Use",
      item: "https://gpn.apps.gauravpatil.site/how-to-use",
    },
  ],
};

export default function GpnHowToUsePage() {
  return (
    <AppLegalLayout app="gpn" title="How to Use GPN Notes" lastUpdated="November 29, 2026">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <GpnGuideBody />
    </AppLegalLayout>
  );
}
