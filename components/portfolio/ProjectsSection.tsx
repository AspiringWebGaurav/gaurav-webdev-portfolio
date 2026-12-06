"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { FaLocationArrow, FaArrowRight, FaGithub, FaBookOpen } from "react-icons/fa6";
import { PinContainer } from "@/components/ui/3d-pin";
import { ProjectImageSlider } from "@/components/portfolio/ProjectImageSlider";
import { cn } from "@/lib/utils";
import { useTheme } from "@/lib/theme";
import { getSubdomainUrl } from "@/lib/theme/navigation";
import { writeThemeCookieSync } from "@/lib/theme/cookie";
import type { ProjectDocument } from "@/types/portfolio";
import { SEED_PROJECTS } from "@/lib/dal/repositories/seed-data";

interface ProjectsSectionProps {
  projects?: ProjectDocument[];
  limit?: number;
}

const getTechName = (iconUrl: string) => {
  const file = iconUrl.split("/").pop()?.replace(/\.(svg|png|webp)$/, "") || "";
  const map: Record<string, string> = {
    re: "React",
    next: "Next.js 15",
    webrtc: "WebRTC (P2P Data Channels)",
    rust: "Rust (Native Systems Engine)",
    tauri: "Tauri (Cross-Platform Desktop)",
    tail: "Tailwind CSS",
    firebase: "Firebase (Real-time Signaling)",
    firestore: "Firestore (Token Lifecycle)",
    cloud: "Cloud & Edge Infrastructure",
    ts: "TypeScript",
    three: "Three.js",
    fm: "Framer Motion",
    stream: "Stream API",
    c: "Cloudinary",
    gsap: "GSAP",
  };
  return map[file] || `${file || "Technology"} Icon`;
};

const isMonochromeWhiteIcon = (iconUrl: string) => {
  const file = iconUrl.split("/").pop()?.toLowerCase() || "";
  return (
    file === "next.svg" ||
    file === "cloud.svg" ||
    file === "three.svg" ||
    file === "link.svg"
  );
};

export const ProjectsSection = ({ projects = SEED_PROJECTS, limit = 6 }: ProjectsSectionProps) => {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined" && window.location.hash === "#projects-explore") {
      const scrollToExplore = () => {
        document.getElementById("projects-explore")?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      };
      requestAnimationFrame(scrollToExplore);
      const t = window.setTimeout(scrollToExplore, 250);
      return () => window.clearTimeout(t);
    }
  }, []);

  const seenSlugs = new Set(projects.map((p) => p.slug));
  const mergedProjects =
    projects.length > 0
      ? [...projects, ...SEED_PROJECTS.filter((p) => !seenSlugs.has(p.slug))]
      : SEED_PROJECTS;
  const sortedProjects = [...mergedProjects].sort((a, b) => (a.order || 0) - (b.order || 0));
  const displayedProjects = limit ? sortedProjects.slice(0, limit) : sortedProjects;

  return (
    <section className="py-20" id="projects">
      <h2 id="featured-projects-heading" className="heading">
        A small selection of <span className="text-[#7C3AED] dark:text-purple">recent projects</span>
      </h2>
      <div className="flex flex-wrap items-center justify-center px-4 pt-4 pb-0 gap-x-24 gap-y-6 mt-8">
        {displayedProjects.map(
          ({
            id,
            title,
            slug,
            description,
            coverImage,
            coverImageLight,
            images,
            imagesLight,
            iconLists,
            liveUrl,
            githubUrl,
            desktopGithubUrl,
            docsUrl,
            licenseStatus,
          }) => {
            const caseStudyUrl = slug ? `/projects/${slug}` : undefined;
            const resolvedLiveUrl = mounted ? getSubdomainUrl(liveUrl, resolvedTheme) : liveUrl;
            const resolvedDocsUrl = docsUrl
              ? (mounted ? getSubdomainUrl(docsUrl, resolvedTheme) : docsUrl)
              : undefined;

            return (
              <div
                className="h-[26rem] sm:h-[29rem] flex items-center justify-center sm:w-[570px] w-[90vw] max-w-[570px]"
                key={id}
              >
                <PinContainer
                  title={liveUrl}
                  href={resolvedLiveUrl}
                  onLinkClick={() => writeThemeCookieSync(resolvedTheme)}
                  className="w-[88vw] sm:w-[536px] max-w-[536px] h-[375px] sm:h-[430px] flex flex-col justify-between select-none"
                >
                  {/* Upper Content Block */}
                  <div>
                    {/* Auto-Sliding Multi-Screenshot Showcase (CLS = 0) */}
                    <ProjectImageSlider
                      images={images && images.length > 0 ? images : [coverImage]}
                      lightImages={
                        imagesLight && imagesLight.length > 0
                          ? imagesLight
                          : coverImageLight
                          ? [coverImageLight]
                          : undefined
                      }
                      title={title}
                      aspectClass="h-44 sm:h-56"
                    />

                    {/* License & Contract Governance Badge */}
                    <div className="mb-1.5 flex items-center h-6">
                      {licenseStatus && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium bg-purple-50 dark:bg-purple/10 text-[#7C3AED] dark:text-purple border border-purple-200 dark:border-purple/30 tracking-tight">
                          {licenseStatus}
                        </span>
                      )}
                    </div>

                    {/* Project Title with Flexible 2-Line Bounds & Zero Collision */}
                    <h3 className="font-bold lg:text-2xl md:text-xl text-base leading-snug min-h-[3rem] sm:min-h-[3.5rem] flex items-center text-slate-900 dark:text-white">
                      {caseStudyUrl ? (
                        <Link
                          href={caseStudyUrl}
                          prefetch={false}
                          className="hover:text-[#7C3AED] dark:hover:text-purple transition-colors line-clamp-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {title}
                        </Link>
                      ) : (
                        <span className="line-clamp-2">{title}</span>
                      )}
                    </h3>

                    {/* Punchy, Easy-to-Read Subtitle with Stable Baseline */}
                    <p className="text-slate-600 dark:text-white-200 text-xs sm:text-sm font-normal line-clamp-2 my-1 leading-relaxed min-h-[2.5rem] sm:min-h-[2.75rem]">
                      {description}
                    </p>
                  </div>

                {/* Bottom Action & Tech Row (Zero Height Shake, No Wrap) */}
                <div className="flex items-center justify-between mt-auto pt-3 border-t border-slate-200/90 dark:border-white/[0.08] gap-1 sm:gap-2">
                  {/* Tech Stack Icons with Recruiter Tooltips */}
                  <div className="flex items-center shrink-0">
                    {(iconLists || []).map((icon, index) => {
                      const isWhite = isMonochromeWhiteIcon(icon);
                      return (
                        <div
                          key={index}
                          className="border border-slate-200/90 dark:border-white/[.15] rounded-full bg-white dark:bg-[#04071D] w-6 h-6 sm:w-8 sm:h-8 flex justify-center items-center shadow-xs dark:shadow-2xs cursor-help hover:scale-110 hover:border-[#7C3AED] dark:hover:border-purple transition-all duration-200"
                          style={{
                            transform: `translateX(-${index * 5}px)`,
                          }}
                          title={getTechName(icon)}
                        >
                          <img
                            src={icon}
                            alt={getTechName(icon)}
                            loading="lazy"
                            decoding="async"
                            className={cn(
                              "p-0.5 sm:p-1 w-full h-full object-contain transition-all duration-200",
                              isWhite && "invert dark:invert-0 opacity-90 hover:opacity-100"
                            )}
                          />
                        </div>
                      );
                    })}
                  </div>

                  {/* Smart Dual-Repository, Docs & Live Site Links */}
                  <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                    {githubUrl && (
                      <a
                        href={githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-[10px] sm:text-xs text-slate-700 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white transition-colors duration-200 font-medium py-1 px-1.5 sm:py-1.5 sm:px-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.04] dark:hover:bg-white/[0.1] border border-slate-200/80 dark:border-white/[0.08]"
                        title="Repository Source Code"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <FaGithub className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                        <span>{desktopGithubUrl ? "Web" : "Code"}</span>
                      </a>
                    )}

                    {desktopGithubUrl && (
                      <a
                        href={desktopGithubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-[10px] sm:text-xs text-slate-700 hover:text-[#7C3AED] dark:text-neutral-300 dark:hover:text-purple transition-colors duration-200 font-medium py-1 px-1.5 sm:py-1.5 sm:px-2 rounded-lg bg-purple-50/80 hover:bg-purple-100/80 dark:bg-white/[0.04] dark:hover:bg-purple/10 border border-purple-200/70 dark:border-white/[0.08] hover:border-purple/40"
                        title="Rust & Tauri Native Desktop App Source Code"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <FaGithub className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#7C3AED] dark:text-purple" />
                        <span>Rust</span>
                      </a>
                    )}

                    {resolvedDocsUrl && (
                      <a
                        href={resolvedDocsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        suppressHydrationWarning
                        className="flex items-center gap-1 text-[10px] sm:text-xs text-indigo-700 hover:text-indigo-900 dark:text-indigo-300 dark:hover:text-white transition-colors duration-200 font-medium py-1 px-1.5 sm:py-1.5 sm:px-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-500/10 dark:hover:bg-indigo-500/20 border border-indigo-200 dark:border-indigo-500/30"
                        title="Developer Documentation"
                        onClick={(e) => {
                          e.stopPropagation();
                          writeThemeCookieSync(resolvedTheme);
                        }}
                      >
                        <FaBookOpen className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-indigo-600 dark:text-indigo-400" />
                        <span>Docs</span>
                      </a>
                    )}

                    <a
                      href={resolvedLiveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      suppressHydrationWarning
                      className="flex items-center gap-1 text-[10px] sm:text-xs text-[#7C3AED] dark:text-purple hover:opacity-80 transition-opacity duration-200 font-medium group/link py-1 px-2 sm:py-1.5 sm:px-2.5 rounded-lg bg-purple-50 dark:bg-purple/10 border border-purple-200 dark:border-purple/30 touch-manipulation"
                      onClick={(e) => {
                        e.stopPropagation();
                        writeThemeCookieSync(resolvedTheme);
                      }}
                    >
                      <span>Live Site</span>
                      <FaLocationArrow className="w-2 h-2 sm:w-2.5 sm:h-2.5 text-[#7C3AED] dark:text-purple group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 transition-transform duration-200" />
                    </a>
                  </div>
                </div>
              </PinContainer>
            </div>
          );
        }
      )}
      </div>

      <div id="projects-explore" className="mt-8 sm:mt-10 flex flex-col items-center justify-center gap-2.5 px-4 scroll-mt-32">
        <Link
          href="/projects"
          prefetch={false}
          className="relative inline-flex items-center justify-center overflow-hidden rounded-xl p-[1.5px] border border-slate-300 dark:border-white/[0.18] hover:border-purple/60 transition-all duration-300 group shadow-[0_4px_16px_rgba(0,0,0,0.06)] dark:shadow-[0_0_20px_rgba(203,172,249,0.15)] hover:shadow-[0_4px_24px_rgba(124,58,237,0.15)] max-w-full"
        >
          {/* 360-Degree Continuous Luminous Conic Beam */}
          <span className="absolute inset-[-1000%] animate-[spin_3s_linear_infinite] bg-[conic-gradient(from_90deg_at_50%_50%,#E2CBFF_0%,#7C3AED_25%,#393BB2_50%,#7C3AED_75%,#E2CBFF_100%)] opacity-80 group-hover:opacity-100 transition-opacity" />

          {/* Solid Inner Body with Exact Matching Radius */}
          <span className="relative z-10 inline-flex items-center justify-center rounded-[10px] bg-white dark:bg-[#04071D] group-hover:bg-slate-50 dark:group-hover:bg-[#070B28] px-5 sm:px-8 py-3 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white backdrop-blur-3xl gap-2 sm:gap-3 transition-colors duration-200 text-center">
            <span className="hidden sm:inline">Explore All {sortedProjects.length} Projects & Architectural Case Studies</span>
            <span className="sm:hidden">Explore All {sortedProjects.length} Projects & Case Studies</span>
            <FaArrowRight className="w-3.5 h-3.5 text-[#7C3AED] dark:text-purple group-hover:translate-x-1 transition-transform duration-200 shrink-0" />
          </span>
        </Link>
        <p className="text-[11px] sm:text-xs text-slate-500 dark:text-[#C1C2D3] font-mono tracking-wide text-center px-2">
          Full catalog with interactive galleries, deep architectural teardowns & GitHub repositories
        </p>
      </div>
    </section>
  );
};
