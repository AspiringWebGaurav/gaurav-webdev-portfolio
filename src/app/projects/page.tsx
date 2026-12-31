import type { Metadata } from "next";
import { AssistantMount } from "@/components/assistant/AssistantMount";
import { ProjectsArchive } from "@/components/projects-archive";
import { loadPortfolioData } from "@/lib/db/portfolio-repo";
import {
  buildProjectsJsonLd,
  buildRouteMetadata,
} from "@/lib/seo/portfolio-seo";

export const revalidate = 3600;

export const metadata: Metadata = buildRouteMetadata({
  title: "All Projects — Gaurav Patil",
  description:
    "Complete archive of web platforms, P2P transfer systems, and native Rust & Tauri Windows utilities engineered by Gaurav Patil.",
  path: "/projects",
  keywords: ["Projects", "Open Source", "Desktop Apps", "WebRTC", "Portfolio"],
  ogAlt: "Gaurav Patil — Engineering Projects Archive",
});

export default async function ProjectsPage() {
  const data = await loadPortfolioData();
  const projectItems = [
    ...data.featuredSystems.map((p) => ({
      title: p.title,
      description: p.summary,
      url: p.liveUrl,
    })),
    ...data.ecosystemApps.map((p) => ({
      title: p.name,
      description: p.summary,
      url: p.docsUrl || p.downloadUrl,
    })),
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(buildProjectsJsonLd(projectItems)),
        }}
      />
      <ProjectsArchive
        featuredSystems={data.featuredSystems}
        ecosystemApps={data.ecosystemApps}
        publishedCatalog={data.publishedCatalog}
      />
      <AssistantMount />
    </>
  );
}
