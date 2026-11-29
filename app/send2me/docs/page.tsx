import type { Metadata } from "next";
import AppLegalLayout from "@/components/apps/AppLegalLayout";
import Send2MeGuideBody from "@/components/apps/Send2MeGuideBody";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Documentation & User Guide | Send2Me",
  description:
    "Official guide and architecture overview for Send2Me — direct peer-to-peer file transfer up to 10GB and live folder sync.",
  alternates: {
    canonical: "https://send2me.apps.gauravpatil.site/docs",
  },
  openGraph: {
    title: "Documentation | Send2Me",
    description:
      "Learn how to install Send2Me for Windows, pair devices, sync folders live, and connect seamlessly with send2me.eu.cc.",
    url: "https://send2me.apps.gauravpatil.site/docs",
    siteName: "Send2Me",
    locale: "en_US",
    type: "website",
  },
};

export default function Send2MeDocsPage() {
  return (
    <AppLegalLayout app="send2me" title="Documentation & User Guide" lastUpdated="November 29, 2026">
      <Send2MeGuideBody />
    </AppLegalLayout>
  );
}
