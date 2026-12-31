"use client";

import { useSearchParams } from "next/navigation";
import { SubViewPage, type SubViewKey } from "@/components/sub-views";
import { ScrollChoreography } from "@/components/motion/ScrollChoreography";
import { AscendProgressPill } from "@/components/motion/AscendProgressPill";
import { NetworkConsciousnessPill } from "@/components/ui/network-consciousness-pill";
import { NavHeader } from "@/components/sections/NavHeader";
import { HeroOpening } from "@/components/sections/HeroOpening";
import { FeaturedSystems } from "@/components/sections/FeaturedSystems";
import { AppsTrack } from "@/components/sections/AppsTrack";
import { PrinciplesSection } from "@/components/sections/PrinciplesSection";
import { CatalogTable } from "@/components/sections/CatalogTable";
import { ExperienceSection } from "@/components/sections/ExperienceSection";
import { ProcessSection } from "@/components/sections/ProcessSection";
import { VoicesMarquee } from "@/components/sections/VoicesMarquee";
import { EngagementSection } from "@/components/sections/EngagementSection";
import { FaqSection } from "@/components/sections/FaqSection";
import { ContactSection } from "@/components/sections/ContactSection";
import { PortfolioFooter } from "@/components/sections/PortfolioFooter";
import { BeamsBackground } from "@/components/ui/beams-background";
import type { PortfolioDataBundle } from "@/lib/db/portfolio-repo";

const VALID_SUBVIEWS = new Set<SubViewKey>([
  "steps",
  "terms",
  "privacy",
  "security",
  "aup",
]);

export function PortfolioStaticDocument({
  otaConfigured,
  data,
}: {
  otaConfigured: boolean;
  data?: PortfolioDataBundle;
}) {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <NavHeader />
      <main id="main">
        <HeroOpening />
        <FeaturedSystems items={data?.featuredSystems} />
        <AppsTrack items={data?.ecosystemApps} />
        <PrinciplesSection />
        <CatalogTable
          featuredSystems={data?.featuredSystems}
          ecosystemApps={data?.ecosystemApps}
          catalogEntries={data?.publishedCatalog}
        />
        <ExperienceSection items={data?.experienceRows} />
        <ProcessSection />
        <VoicesMarquee items={data?.clientVoices} />
        <EngagementSection />
        <FaqSection />
        <div className="relative overflow-clip bg-[var(--color-1)]">
          <BeamsBackground intensity="subtle" palette="brand" className="z-0" />
          <ContactSection />
          <PortfolioFooter otaConfigured={otaConfigured} />
        </div>
      </main>
    </>
  );
}

export function PortfolioViewSwitch({
  otaConfigured,
  data,
}: {
  otaConfigured: boolean;
  data?: PortfolioDataBundle;
}) {
  const searchParams = useSearchParams();
  const rawView = searchParams.get("view")?.trim().toLowerCase() ?? "";

  if (VALID_SUBVIEWS.has(rawView as SubViewKey)) {
    return (
      <SubViewPage
        view={rawView as SubViewKey}
        otaConfigured={otaConfigured}
        legalDocs={data?.legalDocs}
      />
    );
  }

  return (
    <>
      <ScrollChoreography />
      <AscendProgressPill />
      <NetworkConsciousnessPill />
      <PortfolioStaticDocument otaConfigured={otaConfigured} data={data} />
    </>
  );
}
