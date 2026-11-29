import type { Metadata } from "next";
import AppLegalLayout from "@/components/apps/AppLegalLayout";
import Send2MeGuideBody from "@/components/apps/Send2MeGuideBody";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "How to Use & Manual | Send2Me",
  description:
    "Operational guide for Send2Me Windows Desktop Client v0.0.1: installation, SHA-256 verification, P2P pairing, folder sync, and silent OTA updates.",
  alternates: {
    canonical: "https://send2me.apps.gauravpatil.site/how-to-use",
  },
  openGraph: {
    title: "How to Use & Manual | Send2Me",
    description: "Get started with Send2Me for Windows and send2me.eu.cc.",
    url: "https://send2me.apps.gauravpatil.site/how-to-use",
    siteName: "Send2Me",
  },
};

const breadcrumbJsonLd = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "Send2Me",
      item: "https://send2me.apps.gauravpatil.site",
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "How to Use",
      item: "https://send2me.apps.gauravpatil.site/how-to-use",
    },
  ],
};

export default function Send2MeHowToUsePage() {
  return (
    <AppLegalLayout app="send2me" title="How to Use Send2Me" lastUpdated="November 29, 2026">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <Send2MeGuideBody />
    </AppLegalLayout>
  );
}
