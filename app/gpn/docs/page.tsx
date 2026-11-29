import type { Metadata } from "next";
import AppLegalLayout from "@/components/apps/AppLegalLayout";
import GpnGuideBody from "@/components/apps/GpnGuideBody";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Documentation & User Guide | GPN Notes",
  description:
    "Official desktop guide and architecture overview for GPN Notes for Windows — encrypted local-first SQLite workspace and Yjs CRDT sync.",
  alternates: {
    canonical: "https://gpn.apps.gauravpatil.site/docs",
  },
  openGraph: {
    title: "Documentation | GPN Notes",
    description:
      "Learn how GPN Notes stores encrypted notes locally on Windows and syncs cleanly across devices.",
    url: "https://gpn.apps.gauravpatil.site/docs",
    siteName: "GPN Notes",
  },
};

export default function GpnDocsPage() {
  return (
    <AppLegalLayout app="gpn" title="Documentation & User Guide" lastUpdated="November 29, 2026">
      <GpnGuideBody />
    </AppLegalLayout>
  );
}
