import React from "react";

export const TestimonialsSectionSkeleton = () => {
  return (
    <section className="py-20 w-full animate-pulse">
      {/* Headline skeleton */}
      <div className="flex flex-col items-center justify-center mb-10">
        <div className="w-72 sm:w-80 h-9 bg-slate-200 dark:bg-white/25 rounded-md mb-2" />
        <div className="w-40 h-4 bg-purple-100 dark:bg-purple/30 rounded-md" />
      </div>

      <div className="flex flex-col items-center mt-8 sm:mt-10">
        {/* Horizontal Moving Cards container placeholder */}
        <div className="w-full py-4 flex items-center justify-center overflow-hidden gap-4 sm:gap-8 md:gap-12">
          {[1, 2].map((cardIdx) => (
            <div
              key={cardIdx}
              className="w-[84vw] sm:w-[70vw] md:w-[54vw] lg:w-[46vw] max-w-[740px] min-h-[240px] sm:min-h-[270px] rounded-2xl border border-slate-200/90 dark:border-white/20 p-5 sm:p-7 md:p-10 lg:p-12 flex flex-col justify-between shrink-0 skeleton-shimmer bg-white dark:bg-[#0B0F33]/90 shadow-sm dark:shadow-2xl"
            >
              <div className="space-y-3">
                <div className="w-full h-4 bg-slate-200 dark:bg-white/25 rounded-md" />
                <div className="w-5/6 h-4 bg-slate-100 dark:bg-white/20 rounded-md" />
                <div className="w-3/4 h-4 bg-purple-100 dark:bg-purple/25 rounded-md" />
              </div>
              <div className="flex items-center gap-4 mt-6">
                <div className="w-12 h-12 rounded-full bg-purple-100 dark:bg-purple/30 border border-purple-200 dark:border-purple/40" />
                <div className="space-y-2">
                  <div className="w-32 h-5 bg-slate-200 dark:bg-white/25 rounded-md" />
                  <div className="w-44 h-3 bg-purple-100 dark:bg-purple/30 rounded-md" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Partner organizations infinite slider placeholder */}
        <div className="w-full max-w-6xl mx-auto mt-14 md:mt-20 flex flex-col items-center px-2 sm:px-4">
          <div className="w-64 sm:w-72 h-7 rounded-full bg-slate-100 dark:bg-white/10 border border-slate-200/80 dark:border-white/10 mb-8" />
          <div className="w-full flex items-center justify-center gap-4 overflow-hidden py-2 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
            {[1, 2, 3, 4, 5].map((logoIdx) => (
              <div
                key={logoIdx}
                className="shrink-0 flex items-center gap-3 px-5 py-3 rounded-xl bg-white/95 dark:bg-white/[0.03] border border-slate-200/90 dark:border-white/[0.08]"
              >
                <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-white/15 shrink-0" />
                <div className="space-y-1.5">
                  <div className="w-24 h-3.5 bg-slate-200 dark:bg-white/15 rounded" />
                  <div className="w-16 h-2 bg-purple-100 dark:bg-purple/25 rounded" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
