import type { Metadata } from "next";
import { TermsOfServiceContent } from "@/components/legal/TermsOfServiceContent";
import { SEED_TERMS_DOCUMENT } from "@/lib/dal/repositories/seed-data";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Official Terms of Service, operating standards, and unified governance for Gaurav Portfolio (gauravpatil.site, resume.services.gauravpatil.site, contact.services.gauravpatil.site).",
  alternates: {
    canonical: "https://gauravpatil.site/terms",
  },
  openGraph: {
    title: "Terms of Service | Gaurav Portfolio",
    description:
      "Official Terms of Service, operating standards, and unified governance for Gaurav Portfolio (gauravpatil.site, resume.services.gauravpatil.site, contact.services.gauravpatil.site).",
    url: "https://gauravpatil.site/terms",
    siteName: "Gaurav Portfolio",
    type: "website",
    images: [
      {
        url: "https://gauravpatil.site/og-image.png",
        width: 1200,
        height: 630,
        alt: "Terms of Service | Gaurav Portfolio",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Terms of Service | Gaurav Portfolio",
    description:
      "Official Terms of Service, operating standards, and unified governance for Gaurav Portfolio (gauravpatil.site, resume.services.gauravpatil.site, contact.services.gauravpatil.site).",
    creator: "@gauravpatil",
    images: ["https://gauravpatil.site/og-image.png"],
  },
};

export default function TermsPage() {
  return <TermsOfServiceContent initialData={SEED_TERMS_DOCUMENT} />;
}

