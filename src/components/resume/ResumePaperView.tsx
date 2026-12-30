"use client";

import React from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  IoMailOutline,
  IoLocationOutline,
  IoGlobeOutline,
  IoLogoGithub,
  IoLogoLinkedin,
  IoArrowUpOutline,
} from "react-icons/io5";
import type { ResumeData } from "@/types/resume";

interface ResumePaperViewProps {
  data: ResumeData;
  isUnlocked: boolean;
  isDark?: boolean;
}

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

export const ResumePaperView: React.FC<ResumePaperViewProps> = ({
  data,
  isUnlocked,
  isDark = true,
}) => {
  const { basics, skillCategories, experience, projects, education, certifications } = data;
  const prefersReducedMotion = useReducedMotion();

  const surfaceCls = isDark
    ? "bg-[#1C1C1C] text-[#ECE6D8] border-[rgba(236,230,216,0.1)] shadow-[0_28px_72px_-16px_rgba(0,0,0,0.72),0_1px_0_0_rgba(236,230,216,0.07)_inset]"
    : "bg-[#F7F4EC] text-[#161616] border-[rgba(20,20,20,0.1)] shadow-[0_24px_60px_-18px_rgba(20,20,20,0.14),0_1px_0_0_rgba(255,255,255,0.8)_inset]";
  const dividerCls = isDark
    ? "border-[rgba(236,230,216,0.12)] print:border-slate-200"
    : "border-[rgba(20,20,20,0.11)] print:border-slate-200";
  const softCardCls = isDark
    ? "bg-[rgba(236,230,216,0.025)] border-[rgba(236,230,216,0.08)] hover:border-[rgba(255,77,31,0.32)]"
    : "bg-[rgba(20,20,20,0.02)] border-[rgba(20,20,20,0.08)] hover:border-[rgba(224,62,20,0.32)]";
  const headingCls = isDark
    ? "text-[#ECE6D8] print:text-slate-900"
    : "text-[#161616] print:text-slate-900";
  const bodyCls = isDark
    ? "text-[#C7C1B4] print:text-slate-700"
    : "text-[#34322E] print:text-slate-700";
  const mutedCls = isDark
    ? "text-[#A7A194] print:text-slate-600"
    : "text-[#57524A] print:text-slate-600";
  const dateCls = isDark
    ? "text-[#948E82] print:text-slate-500"
    : "text-[#6B665D] print:text-slate-500";
  const iconCls = isDark ? "text-[#7E796F]" : "text-[#8A8479]";
  const accentCls = isDark
    ? "text-[#FF4D1F] print:text-slate-700"
    : "text-[#E03E14] print:text-slate-700";
  const linkHoverCls = isDark ? "hover:text-[#ECE6D8]" : "hover:text-[#161616]";
  const chipCls = isDark
    ? "bg-[rgba(236,230,216,0.05)] border-[rgba(236,230,216,0.09)] text-[#C7C1B4]"
    : "bg-[rgba(20,20,20,0.04)] border-[rgba(20,20,20,0.09)] text-[#3E3B35]";
  const demoBadgeCls = isDark
    ? "text-[#FF4D1F] bg-[#FF4D1F]/10 border-[#FF4D1F]/25 hover:bg-[#FF4D1F]/20"
    : "text-[#D13710] bg-[#FF4D1F]/10 border-[#FF4D1F]/25 hover:bg-[#FF4D1F]/15";
  const ghBadgeCls = isDark
    ? "text-[#A7A194] bg-[rgba(236,230,216,0.05)] border-[rgba(236,230,216,0.1)] hover:text-[#ECE6D8]"
    : "text-[#4D4841] bg-[rgba(20,20,20,0.04)] border-[rgba(20,20,20,0.1)] hover:text-[#161616]";

  const sectionAnim = (delay: number) =>
    prefersReducedMotion
      ? {}
      : {
          initial: false as const,
          animate: isUnlocked
            ? { opacity: 1, y: 0 }
            : { opacity: 0.55, y: 6 },
          transition: {
            duration: 0.65,
            delay: isUnlocked ? delay : 0,
            ease: EASE_OUT_EXPO,
          },
        };

  const projectGridCols =
    projects.length === 3
      ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
      : projects.length >= 4
        ? "grid-cols-1 sm:grid-cols-2"
        : "grid-cols-1 sm:grid-cols-2";

  return (
    <div className="relative w-full flex flex-col items-center justify-start pt-2.5 sm:pt-3 pb-8 sm:pb-10 px-2 xs:px-3 sm:px-5 md:px-6 select-text">
      <div className="mx-auto w-full max-w-[980px]">
        <motion.article
          id="resume-document-page"
          initial={false}
          animate={
            !isUnlocked
              ? {
                  opacity: 0.42,
                  scale: prefersReducedMotion ? 1 : 0.975,
                  y: prefersReducedMotion ? 0 : 10,
                  filter: prefersReducedMotion ? "blur(6px)" : "blur(16px)",
                }
              : {
                  opacity: 1,
                  scale: 1,
                  y: 0,
                  filter: "blur(0px)",
                }
          }
          transition={
            prefersReducedMotion
              ? { duration: 0.25 }
              : {
                  duration: isUnlocked ? 1.1 : 0.4,
                  delay: isUnlocked ? 0.08 : 0,
                  ease: EASE_OUT_EXPO,
                }
          }
          className={`relative w-full border font-sans px-4 xs:px-6 sm:px-8 md:px-10 pt-6 sm:pt-8 md:pt-9 pb-6 sm:pb-8 rounded-2xl transition-colors duration-300 print:bg-white print:text-slate-900 print:border-0 print:m-0 print:p-6 print:shadow-none print:max-w-none print:min-h-0 print:rounded-none will-change-[transform,opacity,filter] ${surfaceCls} ${
            !isUnlocked ? "pointer-events-none select-none" : ""
          }`}
          style={{
            fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          }}
        >
          {/* Subtle top specular hairline accent */}
          <div
            aria-hidden="true"
            className="print:hidden pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[#FF4D1F]/45 to-transparent"
          />

          {/* 1. Symmetric Editorial Header */}
          <motion.header
            {...sectionAnim(0.12)}
            className={`border-b ${dividerCls} pb-4 sm:pb-5 mb-5 sm:mb-6`}
          >
            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-3.5 md:gap-8 items-start md:items-center">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className={`text-2xl xs:text-3xl sm:text-[32px] md:text-[36px] font-extrabold tracking-tight ${headingCls} leading-[1.08]`}>
                    {basics.name}
                  </h1>
                  <span
                    className={`hidden sm:inline-flex print:hidden items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-mono uppercase tracking-[0.06em] ${
                      isDark
                        ? "border-[#FF4D1F]/30 bg-[#FF4D1F]/10 text-[#FF4D1F]"
                        : "border-[#E03E14]/25 bg-[#FF4D1F]/10 text-[#D13710]"
                    }`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                    Verified CV
                  </span>
                </div>
                <p className={`text-xs xs:text-sm sm:text-[15px] font-semibold ${accentCls} mt-1.5 tracking-[0.01em]`}>
                  {basics.label}
                </p>
              </div>

              {/* Right-aligned symmetric contact metadata block */}
              <div className={`flex flex-wrap md:flex-col md:items-end gap-x-4 gap-y-1.5 md:gap-y-1 text-xs sm:text-[12.5px] ${mutedCls} font-medium shrink-0`}>
                <a
                  href={`mailto:${basics.email}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1.5 ${linkHoverCls} transition-colors break-all sm:break-normal`}
                >
                  <IoMailOutline className={`w-3.5 h-3.5 shrink-0 ${iconCls}`} />
                  <span>{basics.email}</span>
                </a>
                <a
                  href={basics.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1.5 ${linkHoverCls} transition-colors`}
                >
                  <IoGlobeOutline className={`w-3.5 h-3.5 shrink-0 ${iconCls}`} />
                  <span>{basics.website.replace("https://", "")}</span>
                </a>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <a
                    href={basics.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1 ${linkHoverCls} transition-colors`}
                  >
                    <IoLogoGithub className={`w-3.5 h-3.5 shrink-0 ${iconCls}`} />
                    <span>GitHub</span>
                  </a>
                  <a
                    href={basics.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1 ${linkHoverCls} transition-colors`}
                  >
                    <IoLogoLinkedin className={`w-3.5 h-3.5 shrink-0 ${iconCls}`} />
                    <span>LinkedIn</span>
                  </a>
                  <span className={`inline-flex items-center gap-1 ${dateCls}`}>
                    <IoLocationOutline className={`w-3.5 h-3.5 shrink-0 ${iconCls}`} />
                    <span>{basics.location}</span>
                  </span>
                </div>
              </div>
            </div>

            {basics.summary && (
              <p
                className={`mt-3.5 sm:mt-4 pl-3 border-l-2 border-[#FF4D1F]/70 print:border-slate-300 text-xs sm:text-[13px] ${bodyCls} leading-relaxed`}
              >
                {basics.summary}
              </p>
            )}
          </motion.header>

          {/* 2. Balanced Zero-Gap Editorial Sections */}
          <div className="space-y-5 sm:space-y-6">
            {/* Row A: Experience (left) | Technical Skills (right) — closely matched heights */}
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,1fr)] print:grid-cols-[1.5fr_1fr] gap-6 lg:gap-7 print:gap-5 items-start">
              <motion.section {...sectionAnim(0.2)} className="min-w-0">
                <h2 className={`flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.14em] ${headingCls} border-b ${dividerCls} pb-1.5 mb-3`}>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1F] print:bg-slate-800" />
                  <span>Experience</span>
                </h2>
                <div className="space-y-4">
                  {experience.map((exp) => (
                    <div key={exp.id} className="group">
                      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5 sm:gap-2 leading-snug">
                        <div className="min-w-0">
                          <span className={`${headingCls} font-bold text-[13.5px] sm:text-[14.5px]`}>
                            {exp.role}
                          </span>
                          <span className={`${iconCls} mx-1.5`}>·</span>
                          <span className={`${accentCls} font-semibold text-[13.5px] sm:text-[14.5px]`}>
                            {exp.company}
                          </span>
                        </div>
                        <span className={`font-mono text-[10.5px] sm:text-[11px] tabular-nums ${dateCls} shrink-0`}>
                          {exp.startDate} – {exp.endDate}
                        </span>
                      </div>
                      <ul className={`mt-1.5 space-y-1 text-xs sm:text-[12.5px] ${bodyCls} leading-relaxed`}>
                        {exp.highlights.map((h, i) => (
                          <li key={i} className="relative pl-3.5">
                            <span
                              aria-hidden="true"
                              className={`absolute left-0 top-[0.58em] h-1 w-1 rounded-full ${
                                isDark ? "bg-[#FF4D1F]/70" : "bg-[#E03E14]/70"
                              } print:bg-slate-500`}
                            />
                            {h}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </motion.section>

              <motion.section
                {...sectionAnim(0.24)}
                className={`min-w-0 lg:border-l lg:pl-6 print:border-l print:pl-4 ${dividerCls}`}
              >
                <h2 className={`flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.14em] ${headingCls} border-b ${dividerCls} pb-1.5 mb-3`}>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1F] print:bg-slate-800" />
                  <span>Technical Skills</span>
                </h2>
                <div className="space-y-3">
                  {skillCategories.map((cat, idx) => (
                    <div key={idx}>
                      <h3 className={`text-[11px] font-semibold ${headingCls} mb-1.5`}>
                        {cat.category}
                      </h3>
                      <div className="flex flex-wrap gap-1">
                        {cat.skills.map((skill) => (
                          <span
                            key={skill}
                            className={`text-[10.5px] leading-none px-2 py-1 rounded-md border ${chipCls} print:border-slate-200 print:text-slate-700`}
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.section>
            </div>

            {/* Row B: Full-width Projects Grid (zero orphan gap!) */}
            <motion.section {...sectionAnim(0.28)}>
              <h2 className={`flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.14em] ${headingCls} border-b ${dividerCls} pb-1.5 mb-3`}>
                <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1F] print:bg-slate-800" />
                <span>Selected Systems &amp; Projects</span>
              </h2>
              <div className={`grid ${projectGridCols} print:grid-cols-3 gap-3 print:gap-2.5 items-stretch`}>
                {projects.map((proj, idx) => {
                  const isOddTabletLast =
                    projects.length % 2 === 1 && idx === projects.length - 1;
                  return (
                    <div
                      key={proj.id}
                      className={`flex flex-col rounded-xl border p-3.5 transition-colors duration-200 print:rounded-none print:border-slate-200 print:bg-transparent print:p-2 ${softCardCls} ${
                        isOddTabletLast ? "sm:col-span-2 lg:col-span-1" : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className={`${headingCls} font-bold text-[13px] leading-tight`}>
                          {proj.name}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          {proj.liveUrl && (
                            <a
                              href={proj.liveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`font-mono text-[9.5px] px-1.5 py-0.5 rounded border inline-flex items-center gap-0.5 transition-colors print:text-slate-700 print:border-slate-300 ${demoBadgeCls}`}
                            >
                              <span>Live</span>
                              <IoArrowUpOutline className="w-2.5 h-2.5 rotate-45" />
                            </a>
                          )}
                          {proj.githubUrl && (
                            <a
                              href={proj.githubUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`font-mono text-[9.5px] px-1.5 py-0.5 rounded border inline-flex items-center transition-colors print:text-slate-600 print:border-slate-300 ${ghBadgeCls}`}
                            >
                              Code
                            </a>
                          )}
                        </div>
                      </div>
                      <p className={`text-[11px] sm:text-[11.5px] ${mutedCls} mt-1.5 leading-snug`}>
                        {proj.description}
                      </p>
                      {proj.highlights.length > 0 && (
                        <ul className={`mt-2 space-y-1 text-[11px] ${bodyCls} leading-snug flex-1`}>
                          {proj.highlights.slice(0, 2).map((h, i) => (
                            <li key={i} className="relative pl-3">
                              <span
                                aria-hidden="true"
                                className={`absolute left-0 top-[0.58em] h-1 w-1 rounded-full ${
                                  isDark ? "bg-[#7E796F]" : "bg-[#9C9589]"
                                } print:bg-slate-400`}
                              />
                              {h}
                            </li>
                          ))}
                        </ul>
                      )}
                      {proj.techStack.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2.5 pt-2 border-t border-dashed border-[rgba(236,230,216,0.08)] print:border-slate-200">
                          {proj.techStack.slice(0, 4).map((tech) => (
                            <span
                              key={tech}
                              className={`font-mono text-[9.5px] px-1.5 py-0.5 rounded border ${chipCls} print:border-slate-200 print:text-slate-600`}
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </motion.section>

            {/* Row C: Balanced 50/50 Bottom Anchor — Education | Certifications */}
            <div className={`grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-5 sm:gap-7 pt-1 border-t ${dividerCls}`}>
              <motion.section {...sectionAnim(0.32)} className="pt-4">
                <h2 className={`flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.14em] ${headingCls} mb-2.5`}>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1F] print:bg-slate-800" />
                  <span>Education</span>
                </h2>
                <div className="space-y-2.5">
                  {education.map((edu) => (
                    <div key={edu.id}>
                      <div className={`font-bold text-[12.5px] ${headingCls} leading-snug`}>
                        {edu.degree}
                      </div>
                      <div className={`text-[11.5px] ${bodyCls} mt-0.5`}>
                        {edu.institution}
                      </div>
                      <div className={`font-mono text-[10.5px] tabular-nums ${dateCls} mt-0.5`}>
                        {edu.startDate} – {edu.endDate}
                        {edu.honors ? ` · ${edu.honors}` : ""}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.section>

              <motion.section
                {...sectionAnim(0.36)}
                className={`pt-4 sm:border-l sm:pl-6 print:border-l print:pl-5 ${dividerCls}`}
              >
                <h2 className={`flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.14em] ${headingCls} mb-2.5`}>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1F] print:bg-slate-800" />
                  <span>Certifications</span>
                </h2>
                <div className="space-y-2">
                  {certifications.map((cert) => (
                    <div key={cert.id} className="leading-snug">
                      <div className={`font-semibold text-[12px] ${headingCls}`}>
                        {cert.name}
                      </div>
                      <div className={`font-mono text-[10.5px] ${dateCls} mt-0.5`}>
                        {cert.issuer} · {cert.date}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.section>
            </div>
          </div>
        </motion.article>
      </div>

      {/* Print Anti-Tamper Notice (Only shows when user attempts Ctrl+P while unauthenticated) */}
      {!isUnlocked && (
        <div className="hidden print:flex flex-col items-center justify-center min-h-[400px] text-center p-10 font-sans text-slate-900">
          <h2 className="text-2xl font-bold mb-3">Protected Verified Resume</h2>
          <p className="text-sm text-slate-600 max-w-md">
            Enter your email and verify your OTP at resume.services.gauravpatil.site to view, print, or save this resume.
          </p>
        </div>
      )}

      {/* Global Print Media Rules */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 10mm;
          }
          body {
            background: #ffffff !important;
            color: #0f172a !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        }
      `}</style>
    </div>
  );
};
