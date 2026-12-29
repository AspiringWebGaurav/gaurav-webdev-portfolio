import type { Metadata } from "next";
import { AssistantMount } from "@/components/assistant/AssistantMount";
import { ProjectsArchive } from "@/components/projects-archive";
import { loadPortfolioData } from "@/lib/db/portfolio-repo";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "All Projects — Gaurav Patil",
  description:
    "Complete archive of web platforms, P2P transfer systems, and native Rust & Tauri Windows utilities engineered by Gaurav Patil.",
};

export default async function ProjectsPage() {
  const data = await loadPortfolioData();
  return (
    <>
      <ProjectsArchive
        featuredSystems={data.featuredSystems}
        ecosystemApps={data.ecosystemApps}
        publishedCatalog={data.publishedCatalog}
      />
      <AssistantMount />
    </>
  );
}
