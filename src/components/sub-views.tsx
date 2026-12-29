"use client";

import { useEffect, useState } from "react";
import { LEGAL_DOCS, NAV_LINKS, PIPELINE_STEPS, type LegalDocConfig, type SubViewId } from "@/data/legal-docs";
import { BASE_VERSION, STORAGE_KEYS, parseVersionParts } from "@/lib/ota";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { NewTabLink } from "@/components/ui/new-tab-link";

export type SubViewKey = SubViewId;

function SubViewHeader({ active, title }: { active: SubViewKey; title: string }) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#e5e4de] bg-[#faf9f5]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
        <div className="flex items-center gap-2.5">
          <NewTabLink
            href="/"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#e5e4de] bg-white px-3.5 py-2 text-xs font-medium text-[#1a1917] transition-colors touch-manipulation hover:border-[#1a1917] md:hidden"
          >
            ← Back
          </NewTabLink>
          <NewTabLink
            href="/"
            className="inline-flex min-h-[40px] items-center font-display text-base tracking-[-0.01em] text-[#1a1917] transition-colors touch-manipulation hover:text-[#ff4d1f] sm:min-h-0"
          >
            Gaurav Patil
          </NewTabLink>
          <span className="hidden text-[#d6d4cc] sm:inline" aria-hidden="true">
            /
          </span>
          <span className="hidden text-xs text-[#5c5a55] sm:inline">{title}</span>
        </div>
        <nav aria-label={`${title} navigation`} className="flex flex-wrap items-center gap-1 sm:gap-1.5">
          <NewTabLink
            href="/"
            className="inline-flex min-h-[40px] items-center rounded-md px-2.5 py-1.5 text-xs text-[#5c5a55] transition-colors touch-manipulation hover:bg-[#efede6] hover:text-[#1a1917] sm:min-h-0"
          >
            Portfolio
          </NewTabLink>
          {NAV_LINKS.map((item) =>
            item.id === active ? (
              <NewTabLink
                key={item.id}
                href={`/?view=${item.id}`}
                aria-current="page"
                className="inline-flex min-h-[40px] items-center rounded-md bg-[#141414] px-2.5 py-1.5 text-xs font-medium text-[#faf9f5] touch-manipulation sm:min-h-0"
              >
                {item.label}
              </NewTabLink>
            ) : (
              <NewTabLink
                key={item.id}
                href={`/?view=${item.id}`}
                className="inline-flex min-h-[40px] items-center rounded-md px-2.5 py-1.5 text-xs text-[#5c5a55] transition-colors touch-manipulation hover:bg-[#efede6] hover:text-[#1a1917] sm:min-h-0"
              >
                {item.label}
              </NewTabLink>
            )
          )}
          <NewTabLink
            href="/"
            className="ml-1 hidden items-center gap-1.5 rounded-full border border-[#e5e4de] bg-white px-3 py-1.5 text-xs font-medium text-[#1a1917] transition-colors hover:border-[#141414] md:inline-flex"
          >
            ← Back to portfolio
          </NewTabLink>
        </nav>
      </div>
    </header>
  );
}

function SubViewFooter({ exclude }: { exclude: SubViewKey }) {
  return (
    <footer className="mt-14 border-t border-[#e5e4de] pt-8 text-xs text-[#5c5a55]">
      <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <NewTabLink href="/" className="inline-flex min-h-[40px] items-center transition-colors touch-manipulation hover:text-[#1a1917] sm:min-h-0">
            Back to portfolio
          </NewTabLink>
          {NAV_LINKS.filter((l) => l.id !== exclude).map((l) => (
            <NewTabLink
              key={l.id}
              href={`/?view=${l.id}`}
              className="inline-flex min-h-[40px] items-center transition-colors touch-manipulation hover:text-[#1a1917] sm:min-h-0"
            >
              {l.label}
            </NewTabLink>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <NewTabLink
            href="mailto:hello@gauravpatil.site"
            className="inline-flex min-h-[40px] items-center underline decoration-[#ff4d1f]/60 underline-offset-4 touch-manipulation hover:text-[#1a1917] sm:min-h-0"
          >
            hello@gauravpatil.site
          </NewTabLink>
          <NewTabLink
            href="/projects"
            className="inline-flex min-h-[40px] items-center underline decoration-[#ff4d1f] underline-offset-4 touch-manipulation hover:text-[#ff4d1f] sm:min-h-0"
          >
            All Projects
          </NewTabLink>
        </div>
      </div>
    </footer>
  );
}

export function SubViewPage({
  view,
  otaConfigured = false,
  legalDocs = LEGAL_DOCS,
}: {
  view: SubViewKey;
  otaConfigured?: boolean;
  legalDocs?: Record<Exclude<SubViewId, "steps">, LegalDocConfig>;
}) {
  const [activeVersion, setActiveVersion] = useState(BASE_VERSION);
  const [activeHash, setActiveHash] = useState<string>(() =>
    typeof window !== "undefined" ? window.location.hash.replace(/^#/, "").trim() : ""
  );

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEYS.version);
        if (saved && parseVersionParts(saved)) {
          setActiveVersion(saved);
        }
      } catch {}
    });
  }, []);

  useEffect(() => {
    const titles: Record<SubViewKey, string> = {
      steps: "OTA Update Pipeline — Gaurav Patil — Portfolio",
      terms: "Terms of Use — Gaurav Patil — Portfolio",
      privacy: "Privacy Policy — Gaurav Patil — Portfolio",
      security: "Security & Integrity — Gaurav Patil — Portfolio",
      aup: "Acceptable Use Policy — Gaurav Patil — Portfolio",
    };
    document.title = titles[view];
  }, [view]);

  useEffect(() => {
    const onHashChange = () => {
      setActiveHash(window.location.hash.replace(/^#/, "").trim());
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    if (!activeHash) return;
    const el = document.getElementById(activeHash);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      el.focus({ preventScroll: true });
    }
  }, [activeHash]);

  if (view === "steps") {
    return (
      <div className="flex min-h-dvh w-full flex-col bg-[#faf9f5] text-[#1a1917]">
        <SubViewHeader active="steps" title="Pipeline Architecture" />
        <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-8 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e5e4de] pb-5">
            <div>
              <h1 className="font-display text-2xl font-normal tracking-[-0.015em] text-[#1a1917] sm:text-3xl">
                OTA Update Pipeline
              </h1>
              <p className="mt-1 text-xs text-[#5c5a55]">
                End-to-end GPHost + Cloudflare R2 lifecycle with GP__OTA1 AES-256-GCM decryption &amp; clean-boot probation.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`rounded-md border px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.04em] ${
                  otaConfigured
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-[#ff4d1f]/30 bg-[#f6f3ec] text-[#5c5a55]"
                }`}
              >
                {otaConfigured ? "OTA Connected" : "Standby (Key Pending)"}
              </span>
              <span className="rounded-md border border-[#e5e4de] bg-white px-2.5 py-1 font-mono text-xs text-[#5c5a55]">
                V{activeVersion.replace(/^v/i, "")}
              </span>
            </div>
          </div>

          <SpotlightCard variant="light" className="mt-6 w-full overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#e5e4de] bg-[#f6f3ec] font-mono text-[10px] uppercase tracking-[0.08em] text-[#5c5a55]">
                    <th className="w-12 px-4 py-2.5">#</th>
                    <th className="w-56 px-4 py-2.5">Stage</th>
                    <th className="px-4 py-2.5">Behavior</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#efede6]">
                  {PIPELINE_STEPS.map((row) => (
                    <tr key={row.step}>
                      <td className="px-4 py-2.5 font-mono text-[#5c5a55]">{row.step}</td>
                      <td className="px-4 py-2.5">
                        <span className={`inline-block rounded px-2 py-0.5 font-mono text-[11px] font-medium ${row.tone}`}>
                          {row.title}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-[#524f49]">{row.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SpotlightCard>

          <SubViewFooter exclude="steps" />
        </main>
      </div>
    );
  }

  const doc = legalDocs[view] ?? LEGAL_DOCS[view];

  return (
    <div className="flex min-h-dvh w-full flex-col bg-[#faf9f5] text-[#1a1917]">
      <SubViewHeader active={doc.id} title={doc.navTitle} />
      <main className="mx-auto w-full max-w-[68ch] flex-1 px-5 pb-20 pt-10 sm:px-8 sm:pt-16">
        <div className="text-center">
          <h1 className="font-display text-3xl font-normal tracking-[-0.015em] text-[#1a1917] sm:text-[42px] sm:leading-[1.15]">
            {doc.pageTitle}
          </h1>
          <p className="mt-4 font-mono text-xs text-[#5c5a55]">{doc.meta}</p>
          <p className="mx-auto mt-6 max-w-[58ch] text-sm leading-relaxed text-[#524f49]">
            {doc.subtitle}
          </p>
        </div>

        <SpotlightCard variant="light" className="mt-10 w-full bg-[#f6f3ec] p-4 sm:p-5">
          <p className="text-xs leading-relaxed text-[#524f49]">
            <strong className="font-semibold text-[#1a1917]">{doc.calloutLabel}</strong>{" "}
            {doc.calloutText}{" "}
            <NewTabLink
              href="/projects"
              className="underline decoration-[#ff4d1f] underline-offset-4 hover:text-[#ff4d1f]"
            >
              All Projects
            </NewTabLink>
            .
          </p>
        </SpotlightCard>

        <SpotlightCard variant="light" className="mt-8 w-full p-4 sm:p-5">
          <nav aria-label="Table of contents">
            <p className="text-xs font-semibold text-[#1a1917]">In this document</p>
            <ul className="mt-3 space-y-1.5">
              {doc.sections.map((sec) => {
                const active = activeHash === sec.id;
                return (
                  <li key={sec.id}>
                    <a
                      href={`#${sec.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        window.history.replaceState(null, "", `${window.location.search}#${sec.id}`);
                        setActiveHash(sec.id);
                      }}
                      className={`flex min-h-[44px] items-center rounded px-2.5 py-2 text-xs transition-colors touch-manipulation hover:bg-[#f6f3ec] hover:text-[#1a1917] ${
                        active ? "bg-[#ff4d1f]/10 font-semibold text-[#ff4d1f]" : "text-[#5c5a55]"
                      }`}
                    >
                      {sec.heading}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        </SpotlightCard>

        <div className="mt-12 space-y-6">
          {doc.sections.map((sec) => {
            const active = activeHash === sec.id;
            return (
              <SpotlightCard
                key={sec.id}
                variant="light"
                className={`w-full p-5 sm:p-6 ${
                  active ? "border-[#ff4d1f] bg-[#f6f3ec]" : "border-[#e5e4de] bg-white"
                }`}
              >
                <section
                  id={sec.id}
                  tabIndex={-1}
                  className="scroll-mt-24 focus:outline-none"
                >
                  <h2 className="font-display text-lg font-normal leading-snug text-[#1a1917] sm:text-xl">
                    <a
                      href={`#${sec.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        window.history.replaceState(null, "", `${window.location.search}#${sec.id}`);
                        setActiveHash(sec.id);
                      }}
                      className="inline-flex items-baseline gap-2 rounded hover:text-[#ff4d1f] focus:outline-none focus-visible:underline"
                    >
                      <span>{sec.heading}</span>
                      <span className="font-mono text-xs font-normal text-[#5c5a55]" aria-hidden="true">
                        #
                      </span>
                    </a>
                  </h2>
                  <p className="mt-2.5 rounded-lg bg-[#f6f3ec] px-3.5 py-2.5 text-xs leading-relaxed text-[#524f49]">
                    <strong className="font-semibold text-[#1a1917]">In short:</strong> {sec.summary}
                  </p>
                  <div className="mt-4 space-y-3.5 text-[13.5px] leading-[1.75] text-[#3b3833]">
                    <p>{sec.body}</p>
                  </div>
                </section>
              </SpotlightCard>
            );
          })}
        </div>

        <SubViewFooter exclude={doc.id} />
      </main>
    </div>
  );
}
