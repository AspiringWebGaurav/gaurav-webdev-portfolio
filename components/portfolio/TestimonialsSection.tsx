"use client";

import React from "react";
import { ArrowUpRight } from "lucide-react";
import { InfiniteMovingCards } from "@/components/ui/InfiniteMovingCards";
import { InfiniteSlider } from "@/components/ui/infinite-slider";
import type { TestimonialDocument, ClientDocument } from "@/types/portfolio";
import { SEED_TESTIMONIALS, SEED_CLIENTS } from "@/lib/dal/repositories/seed-data";
import { cn } from "@/lib/utils";

interface TestimonialsSectionProps {
  testimonials?: TestimonialDocument[];
  clients?: ClientDocument[];
}

const CLIENT_BADGE_META: Record<
  string,
  { title: string; subtitle: string; accentClass: string; serif?: boolean }
> = {
  "/clients/vatvruksha-name.svg": {
    title: "VATVRUKSHA",
    subtitle: "ENGINEERING",
    accentClass: "text-purple-600 dark:text-[#C084FC]",
  },
  "/clients/gurudatta-name.svg": {
    title: "GURUDATTA",
    subtitle: "GROUP OF SERVICES",
    accentClass: "text-blue-600 dark:text-[#60A5FA]",
  },
  "/clients/palash-name.svg": {
    title: "PALASH",
    subtitle: "RESTO & FINEDINE",
    accentClass: "text-amber-600 dark:text-[#FBBF24]",
  },
  "/clients/fintech-name.svg": {
    title: "STEALTH FINTECH",
    subtitle: "🔒 CONFIDENTIAL · NDA",
    accentClass: "text-sky-600 dark:text-[#38BDF8]",
  },
  "/clients/saas-name.svg": {
    title: "ENTERPRISE SAAS",
    subtitle: "VERIFIED CONTRACT",
    accentClass: "text-emerald-600 dark:text-[#34D399]",
  },
  "/clients/erp-name.svg": {
    title: "ENTERPRISE ERP",
    subtitle: "🔒 GMP PORTAL · NDA",
    accentClass: "text-indigo-600 dark:text-[#818CF8]",
  },
  "/clients/cloud-name.svg": {
    title: "PRIVATE CLOUD",
    subtitle: "ENCRYPTED STORAGE",
    accentClass: "text-teal-600 dark:text-[#2DD4BF]",
  },
  "/clients/relay-name.svg": {
    title: "RELAY INFRA",
    subtitle: "ZERO-DROP DISPATCH",
    accentClass: "text-rose-600 dark:text-[#FB7185]",
  },
  "/clients/esports-name.svg": {
    title: "ESPORTS ARENA",
    subtitle: "TOURNAMENT ENGINE",
    accentClass: "text-fuchsia-600 dark:text-[#E879F9]",
  },
};

export const TestimonialsSection = ({
  testimonials = SEED_TESTIMONIALS,
  clients = SEED_CLIENTS,
}: TestimonialsSectionProps) => {
  const baseTestimonials =
    testimonials && testimonials.length > 0
      ? testimonials
      : SEED_TESTIMONIALS;

  const existingTestimonialIds = new Set(baseTestimonials.map((t) => t.id));
  const activeTestimonials = [
    ...baseTestimonials,
    ...SEED_TESTIMONIALS.filter((st) => !existingTestimonialIds.has(st.id)),
  ].sort((a, b) => (a.order || 0) - (b.order || 0));

  const formattedTestimonials = activeTestimonials.map((t) => {
    const isAnonymous =
      t.name.toLowerCase().includes("anonymous") ||
      t.name.toLowerCase().includes("confidential") ||
      (t.company && t.company.toLowerCase().includes("nda"));

    return {
      quote: t.quote,
      name: t.name,
      title: t.role && t.company ? `${t.role} · ${t.company}` : t.role || t.company,
      avatar: t.avatarUrl || "/profile.webp",
      isAnonymous: Boolean(isAnonymous),
      socialUrl: t.socialUrl,
    };
  });

  const baseClients =
    clients && clients.length > 0
      ? clients
      : SEED_CLIENTS;

  const existingClientIds = new Set(baseClients.map((c) => c.id));
  const activeClients = [
    ...baseClients,
    ...SEED_CLIENTS.filter((sc) => !existingClientIds.has(sc.id)),
  ];

  const sortedClients = [...activeClients].sort((a, b) => (a.order || 0) - (b.order || 0));

  return (
    <section className="py-20">
      <h2 className="heading">
        Kind words from <span className="text-[#7C3AED] dark:text-purple">satisfied clients</span>
      </h2>

      <div className="flex flex-col items-center mt-8 sm:mt-10">
        <div className="w-full py-2 rounded-md flex flex-col antialiased items-center justify-center relative overflow-hidden">
          <InfiniteMovingCards
            items={formattedTestimonials}
            direction="right"
            speed="fast"
          />
        </div>

        {/* Partner Organizations & Verified Commercial Engagements */}
        <div
          id="clients"
          className="w-full max-w-6xl mx-auto mt-10 sm:mt-14 md:mt-16 flex flex-col items-center px-2 sm:px-4"
        >
          <div className="flex items-center justify-center gap-2 px-3 sm:px-3.5 py-1.5 rounded-full bg-slate-100 dark:bg-[#0E1328]/80 border border-slate-200/90 dark:border-white/10 text-[9.5px] sm:text-[11px] font-mono uppercase tracking-[0.12em] sm:tracking-[0.2em] text-slate-700 dark:text-[#C1C2D3]/70 mb-6 sm:mb-8 shadow-sm text-center max-w-full">
            <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 shrink-0" />
            <span>Partner Organizations &amp; Commercial Contracts</span>
          </div>

          <div className="w-full relative [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)] sm:[mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
            <InfiniteSlider
              gap={16}
              duration={14}
              durationOnHover={38}
              className="w-full py-2"
            >
              {sortedClients.map((client) => {
                const badgeMeta = client.nameImgUrl
                  ? CLIENT_BADGE_META[client.nameImgUrl]
                  : undefined;

                const content = (
                  <>
                    {client.iconUrl && (
                      <img
                        src={client.iconUrl}
                        alt={client.name}
                        loading="eager"
                        decoding="async"
                        className="w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 object-contain shrink-0 transition-transform duration-300 group-hover:scale-105"
                      />
                    )}
                    {badgeMeta ? (
                      <div className="flex flex-col items-start text-left leading-tight">
                        <span className="text-xs sm:text-[14px] md:text-[15px] font-semibold tracking-[0.1em] text-slate-900 dark:text-white transition-colors whitespace-nowrap">
                          {badgeMeta.title}
                        </span>
                        <span
                          className={cn(
                            "mt-0.5 text-[8px] sm:text-[8.5px] font-medium tracking-[0.16em] uppercase whitespace-nowrap",
                            badgeMeta.accentClass
                          )}
                        >
                          {badgeMeta.subtitle}
                        </span>
                      </div>
                    ) : client.nameImgUrl ? (
                      <img
                        src={client.nameImgUrl}
                        alt={client.name}
                        loading="eager"
                        decoding="async"
                        width={client.logoWidth || 140}
                        className="h-5 sm:h-6 md:h-7 max-w-[115px] sm:max-w-[160px] w-auto object-contain opacity-90 group-hover:opacity-100 transition-opacity"
                      />
                    ) : (
                      <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-white/90 group-hover:text-black dark:group-hover:text-white transition-colors whitespace-nowrap">
                        {client.name}
                      </span>
                    )}
                    {client.websiteUrl && (
                      <ArrowUpRight
                        aria-hidden="true"
                        className="w-3.5 h-3.5 ml-0.5 text-slate-400 dark:text-white/35 group-hover:text-purple-600 dark:group-hover:text-purple group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-300 shrink-0"
                      />
                    )}
                  </>
                );

                const cardClasses =
                  "group shrink-0 flex items-center justify-center gap-2.5 sm:gap-3 px-3.5 sm:px-5 py-2.5 sm:py-3 rounded-xl bg-white/95 hover:bg-slate-50 dark:bg-white/[0.03] dark:hover:bg-white/[0.06] border border-slate-200/90 dark:border-white/[0.08] hover:border-purple-500/40 dark:hover:border-purple/40 transition-all duration-300 shadow-sm dark:shadow-sm backdrop-blur-sm";

                return client.websiteUrl ? (
                  <a
                    key={client.id}
                    href={client.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cardClasses}
                    title={`View ${client.name} verified profile`}
                  >
                    {content}
                  </a>
                ) : (
                  <div key={client.id} className={cardClasses}>
                    {content}
                  </div>
                );
              })}
            </InfiniteSlider>
          </div>
        </div>
      </div>
    </section>
  );
};
