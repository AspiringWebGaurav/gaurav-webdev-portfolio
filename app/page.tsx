import dynamic from "next/dynamic";
import { HeroSection } from "@/components/portfolio/HeroSection";
import { FloatingNav } from "@/components/ui/FloatingNav";
import ScrollToTop from "@/components/ui/ScrollToTop";
import { LivePortfolioSync } from "@/components/portfolio/LivePortfolioSync";
import { getPortfolioData } from "@/lib/public-data/getPortfolioData";
import { PortfolioJsonLd } from "@/components/seo/JsonLd";

import {
  GridSectionSkeleton,
  ProjectsSectionSkeleton,
  TestimonialsSectionSkeleton,
  ExperienceSectionSkeleton,
  ApproachSectionSkeleton,
  FooterSectionSkeleton,
} from "@/components/portfolio/skeletons";
import { AssistantBubbleSkeleton, AssistantErrorBoundary } from "@/components/assistant";

// Dynamically chunk and defer below-the-fold modules with dedicated skeletons
const GridSection = dynamic(
  () => import("@/components/portfolio/GridSection").then((m) => m.GridSection),
  { loading: () => <GridSectionSkeleton /> }
);
const ProjectsSection = dynamic(
  () => import("@/components/portfolio/ProjectsSection").then((m) => m.ProjectsSection),
  { loading: () => <ProjectsSectionSkeleton /> }
);
const EcosystemAppsSection = dynamic(
  () => import("@/components/portfolio/EcosystemAppsSection").then((m) => m.EcosystemAppsSection)
);
const TestimonialsSection = dynamic(
  () => import("@/components/portfolio/TestimonialsSection").then((m) => m.TestimonialsSection),
  { loading: () => <TestimonialsSectionSkeleton /> }
);
const ExperienceSection = dynamic(
  () => import("@/components/portfolio/ExperienceSection").then((m) => m.ExperienceSection),
  { loading: () => <ExperienceSectionSkeleton /> }
);
const ApproachSection = dynamic(
  () => import("@/components/portfolio/ApproachSection").then((m) => m.ApproachSection),
  { loading: () => <ApproachSectionSkeleton /> }
);
const FooterSection = dynamic(
  () => import("@/components/portfolio/FooterSection").then((m) => m.FooterSection),
  { loading: () => <FooterSectionSkeleton /> }
);
const AssistantBubble = dynamic(
  () => import("@/components/assistant").then((m) => m.AssistantBubble),
  { loading: () => <AssistantBubbleSkeleton /> }
);

export const revalidate = 86400; // 24-hour baseline ISR (revalidated on-demand via CMS actions)

export default async function Home() {
  const data = await getPortfolioData();

  const rawNav = data.navigation && data.navigation.length > 0 ? [...data.navigation] : [];

  const hasApps = rawNav.some(
    (item) => item.link.includes("apps") || item.name.toLowerCase() === "apps"
  );
  if (!hasApps) {
    const projIdx = rawNav.findIndex((i) => i.link.includes("projects"));
    const appsItem = {
      id: "nav_apps",
      name: "Apps",
      link: "https://apps.gauravpatil.site",
      order: 2,
      isVisible: true,
    };
    if (projIdx !== -1) {
      rawNav.splice(projIdx + 1, 0, appsItem);
    } else {
      rawNav.push(appsItem);
    }
  }

  const hasResume = rawNav.some(
    (item) => item.link.includes("resume") || item.name.toLowerCase() === "resume"
  );
  if (!hasResume) {
    const contactIdx = rawNav.findIndex((i) => i.link.includes("contact"));
    const resumeItem = {
      id: "nav_resume",
      name: "Resume",
      link: "https://resume.services.gauravpatil.site",
      order: 4,
      isVisible: true,
    };
    if (contactIdx !== -1) {
      rawNav.splice(contactIdx, 0, resumeItem);
    } else {
      rawNav.push(resumeItem);
    }
  }

  const formattedNav = rawNav.map((item) => ({
    name: item.name,
    link: item.link,
  }));

  return (
    <main className="relative bg-[#FAFAFA] dark:bg-black-100 text-slate-900 dark:text-white flex justify-center items-center flex-col mx-auto sm:px-10 px-5 overflow-clip transition-colors duration-200">
      <PortfolioJsonLd data={data} />
      <LivePortfolioSync />
      <div className="max-w-7xl w-full">
        <FloatingNav navItems={formattedNav} />

        {/* Critical first fold */}
        <HeroSection data={data.hero} />

        {/* Below-the-fold modules */}
        <div id="about" className="w-full scroll-mt-24 sm:scroll-mt-28">
          <GridSection cards={data.cards} />
        </div>

        <div id="projects" className="w-full scroll-mt-24 sm:scroll-mt-28">
          <ProjectsSection projects={data.projects} />
        </div>

        <div id="apps" className="w-full scroll-mt-24 sm:scroll-mt-28">
          <EcosystemAppsSection />
        </div>

        <div id="testimonials" className="w-full scroll-mt-24 sm:scroll-mt-28">
          <TestimonialsSection
            testimonials={data.testimonials}
            clients={data.clients}
          />
        </div>

        <div id="experience" className="w-full scroll-mt-24 sm:scroll-mt-28">
          <ExperienceSection experience={data.experience} />
        </div>

        <div id="approach" className="w-full scroll-mt-24 sm:scroll-mt-28">
          <ApproachSection phases={data.phases} />
        </div>

        <div id="contact" className="w-full scroll-mt-24 sm:scroll-mt-28">
          <FooterSection
            cta={data.cta}
            footer={data.footer}
            socialLinks={data.socialLinks}
          />
        </div>

        <ScrollToTop />
        <AssistantErrorBoundary>
          <AssistantBubble config={data.assistant} />
        </AssistantErrorBoundary>
      </div>
    </main>
  );
}
