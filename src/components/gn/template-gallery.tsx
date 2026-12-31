"use client";

import { useMemo, useState, type PointerEvent } from "react";
import { motion } from "motion/react";
import {
  ArrowRight,
  CopyPlus,
  Eye,
  LayoutGrid,
  List,
  Pencil,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import {
  TEMPLATE_CATEGORIES,
  type NewsletterTemplate,
  type TemplateCategory,
} from "@/lib/gn/newsletter-templates";

type CategoryFilter = "all" | "starred" | "saved" | TemplateCategory;
type ViewMode = "grid" | "list";

const STORAGE_VIEW_KEY = "gn-template-view";

const CATEGORY_DOT: Record<string, string> = {
  welcome: "bg-emerald-500",
  release: "bg-sky-500",
  digest: "bg-violet-500",
  personal: "bg-amber-500",
  engineering: "bg-cyan-500",
  design: "bg-pink-500",
  growth: "bg-lime-500",
  community: "bg-orange-500",
  career: "bg-indigo-500",
  security: "bg-red-500",
  ops: "bg-slate-500",
  seasonal: "bg-rose-500",
  saved: "bg-emerald-400",
};

function getInitialView(): ViewMode {
  if (typeof window === "undefined") return "grid";
  try {
    return window.localStorage.getItem(STORAGE_VIEW_KEY) === "list"
      ? "list"
      : "grid";
  } catch {
    return "grid";
  }
}

function getBodySnippet(body: string): string {
  return body
    .replace(/^#+\s+/gm, "")
    .replace(/^[-*]\s+/gm, "")
    .replace(/\n+/g, " ")
    .trim();
}

export function TemplateGallery({
  allTemplates,
  filteredTemplates,
  customTemplatesCount,
  categoryFilter,
  onCategoryChange,
  templateSearch,
  onSearchChange,
  starredIds,
  onToggleStar,
  onUseTemplate,
  onDuplicateTemplate,
  onPreviewTemplate,
  onEditTemplate,
  onDeleteTemplate,
}: {
  allTemplates: NewsletterTemplate[];
  filteredTemplates: NewsletterTemplate[];
  customTemplatesCount: number;
  categoryFilter: CategoryFilter;
  onCategoryChange: (next: CategoryFilter) => void;
  templateSearch: string;
  onSearchChange: (next: string) => void;
  starredIds: string[];
  onToggleStar: (id: string) => void;
  onUseTemplate: (template: NewsletterTemplate) => void;
  onDuplicateTemplate: (template: NewsletterTemplate) => void;
  onPreviewTemplate: (template: NewsletterTemplate) => void;
  onEditTemplate: (template: NewsletterTemplate) => void;
  onDeleteTemplate: (template: NewsletterTemplate) => void;
}) {
  const [viewMode, setViewMode] = useState<ViewMode>(getInitialView);

  const changeViewMode = (mode: ViewMode) => {
    setViewMode(mode);
    try {
      window.localStorage.setItem(STORAGE_VIEW_KEY, mode);
    } catch {
      // Ignore storage restrictions
    }
  };

  // Precompute category counts once per library change (zero work on hover/scroll).
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: allTemplates.length };
    for (const tpl of allTemplates) {
      if (!tpl.isCustom) {
        counts[tpl.category] = (counts[tpl.category] ?? 0) + 1;
      }
    }
    return counts;
  }, [allTemplates]);

  // Lightweight GPU-only Aceternity pointer spotlight (CSS vars, zero re-renders).
  const handleCardSpotlight = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === "touch") return;
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty("--my", `${event.clientY - rect.top}px`);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col p-4 sm:p-5 lg:px-7 lg:py-4">
      {/* Upgraded Filter, Search & View Toggle Bar */}
      <div className="mb-4 flex shrink-0 flex-col gap-3">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          {/* Search input with clear button */}
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--fg-subtle)]" />
            <input
              type="text"
              value={templateSearch}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={`Search ${allTemplates.length} templates…`}
              className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] pr-8 pl-8 text-xs text-[var(--fg)] placeholder:text-[var(--fg-subtle)] transition-colors focus:border-[var(--border-strong)] focus:outline-none"
            />
            {templateSearch ? (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-[var(--fg-subtle)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
              >
                <X className="h-3 w-3" />
              </button>
            ) : null}
          </div>

          {/* Right status + Grid/List toggle */}
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <span className="text-[11px] text-[var(--fg-subtle)] tabular-nums">
              Showing{" "}
              <span className="font-medium text-[var(--fg)]">
                {filteredTemplates.length}
              </span>{" "}
              of {allTemplates.length}
            </span>

            <div
              role="group"
              aria-label="Template view mode"
              className="inline-flex shrink-0 items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5"
            >
              {(
                [
                  { id: "grid", label: "Grid", icon: LayoutGrid },
                  { id: "list", label: "List", icon: List },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const active = viewMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => changeViewMode(opt.id)}
                    aria-pressed={active}
                    aria-label={`${opt.label} view`}
                    className={`relative inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium transition-colors ${
                      active
                        ? "text-[var(--fg)]"
                        : "text-[var(--fg-subtle)] hover:text-[var(--fg)]"
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId="gn-template-view-pill"
                        transition={{ type: "spring", stiffness: 460, damping: 34 }}
                        className="absolute inset-0 rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] shadow-xs"
                      />
                    ) : null}
                    <Icon className="relative h-3.5 w-3.5" />
                    <span className="relative hidden sm:inline">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Spring-animated Category Rail with live counts */}
        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto pb-0.5">
          {TEMPLATE_CATEGORIES.map((cat) => {
            const active = categoryFilter === cat.id;
            const count = categoryCounts[cat.id] ?? 0;
            const dotColor = CATEGORY_DOT[cat.id];
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onCategoryChange(cat.id)}
                className={`relative inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                  active
                    ? "text-[var(--accent-fg)]"
                    : "text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="gn-template-cat-pill"
                    transition={{ type: "spring", stiffness: 440, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-[var(--accent)]"
                  />
                ) : null}
                {cat.id !== "all" && dotColor ? (
                  <span
                    aria-hidden="true"
                    className={`relative h-1.5 w-1.5 rounded-full ${
                      active ? "bg-[var(--accent-fg)]/80" : dotColor
                    }`}
                  />
                ) : null}
                <span className="relative">{cat.label}</span>
                <span
                  className={`relative font-mono text-[9.5px] tabular-nums ${
                    active ? "text-[var(--accent-fg)]/70" : "text-[var(--fg-subtle)]"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}

          {starredIds.length > 0 ? (
            <button
              type="button"
              onClick={() => onCategoryChange("starred")}
              className={`relative inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                categoryFilter === "starred"
                  ? "text-[var(--accent-fg)]"
                  : "text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
              }`}
            >
              {categoryFilter === "starred" ? (
                <motion.span
                  layoutId="gn-template-cat-pill"
                  transition={{ type: "spring", stiffness: 440, damping: 34 }}
                  className="absolute inset-0 rounded-full bg-[var(--accent)]"
                />
              ) : null}
              <Star className="relative h-3 w-3 text-amber-500" fill="currentColor" />
              <span className="relative">Starred</span>
              <span
                className={`relative font-mono text-[9.5px] tabular-nums ${
                  categoryFilter === "starred"
                    ? "text-[var(--accent-fg)]/70"
                    : "text-[var(--fg-subtle)]"
                }`}
              >
                {starredIds.length}
              </span>
            </button>
          ) : null}

          {customTemplatesCount > 0 ? (
            <button
              type="button"
              onClick={() => onCategoryChange("saved")}
              className={`relative inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                categoryFilter === "saved"
                  ? "text-[var(--accent-fg)]"
                  : "text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
              }`}
            >
              {categoryFilter === "saved" ? (
                <motion.span
                  layoutId="gn-template-cat-pill"
                  transition={{ type: "spring", stiffness: 440, damping: 34 }}
                  className="absolute inset-0 rounded-full bg-[var(--accent)]"
                />
              ) : null}
              <span className="relative">Saved</span>
              <span
                className={`relative font-mono text-[9.5px] tabular-nums ${
                  categoryFilter === "saved"
                    ? "text-[var(--accent-fg)]/70"
                    : "text-[var(--fg-subtle)]"
                }`}
              >
                {customTemplatesCount}
              </span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Scrollable Library Content */}
      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        {filteredTemplates.length === 0 ? (
          <div className="flex h-52 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--border)] text-center">
            <p className="text-xs font-medium text-[var(--fg)]">
              No templates found
            </p>
            <p className="text-[11px] text-[var(--fg-subtle)]">
              Try a different keyword or reset the category filter.
            </p>
            <button
              type="button"
              onClick={() => {
                onSearchChange("");
                onCategoryChange("all");
              }}
              className="mt-1 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-[11px] font-medium text-[var(--fg)] transition-colors hover:border-[var(--border-strong)]"
            >
              Show all {allTemplates.length}
            </button>
          </div>
        ) : viewMode === "grid" ? (
          /* Editorial Mini-Letter Card Grid */
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {filteredTemplates.map((template) => {
              const isStarred = starredIds.includes(template.id);
              const dotClass =
                CATEGORY_DOT[template.isCustom ? "saved" : template.category] ??
                "bg-zinc-400";
              const snippet = getBodySnippet(template.draft.body);

              return (
                <article
                  key={template.id}
                  onPointerMove={handleCardSpotlight}
                  onClick={() => onPreviewTemplate(template)}
                  onDoubleClick={() => onUseTemplate(template)}
                  className="template-card group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:shadow-[0_10px_28px_-14px_rgba(0,0,0,0.18)]"
                >
                  {/* Subtle GPU-only Aceternity hover spotlight */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-px rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    style={{
                      background:
                        "radial-gradient(240px circle at var(--mx, 50%) var(--my, 0%), color-mix(in srgb, var(--fg) 6%, transparent), transparent 70%)",
                    }}
                  />

                  {/* Mini Email Preview Thumbnail */}
                  <div className="relative border-b border-[var(--border)] bg-[var(--surface)] px-3.5 pt-3 pb-3">
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors group-hover:border-[var(--border-strong)]">
                      <div className="flex items-center justify-between gap-2 text-[9.5px] text-[var(--fg-subtle)]">
                        <span className="inline-flex min-w-0 items-center gap-1.5 font-medium">
                          <span className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded bg-[var(--accent)] text-[7px] font-bold text-[var(--accent-fg)]">
                            GN
                          </span>
                          <span className="truncate">Gaurav Patil</span>
                        </span>
                        <span className="shrink-0 capitalize">
                          {template.isCustom ? "Saved" : template.category}
                        </span>
                      </div>

                      <div className="mt-2 truncate text-[11px] font-semibold tracking-tight text-[var(--fg)]">
                        {template.draft.subject}
                      </div>
                      <p className="mt-1 line-clamp-2 min-h-[2.3em] text-[10.5px] leading-[1.35] text-[var(--fg-muted)]">
                        {snippet || template.draft.previewText || template.summary}
                      </p>
                    </div>

                    {/* Floating quick star & edit controls */}
                    <div
                      className="absolute top-2 right-2 flex items-center gap-0.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)]/92 p-0.5 opacity-100 backdrop-blur-sm transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleStar(template.id)}
                        title={isStarred ? "Unstar" : "Star"}
                        aria-label={`${isStarred ? "Unstar" : "Star"} ${template.name}`}
                        className={`rounded-md p-1 transition-colors hover:bg-[var(--surface-muted)] ${
                          isStarred
                            ? "text-amber-500"
                            : "text-[var(--fg-subtle)] hover:text-[var(--fg)]"
                        }`}
                      >
                        <Star
                          className="h-3 w-3"
                          fill={isStarred ? "currentColor" : "none"}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicateTemplate(template)}
                        title="Duplicate to Saved"
                        aria-label={`Duplicate ${template.name}`}
                        className="rounded-md p-1 text-[var(--fg-subtle)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
                      >
                        <CopyPlus className="h-3 w-3" />
                      </button>
                      {template.isCustom ? (
                        <>
                          <button
                            type="button"
                            onClick={() => onEditTemplate(template)}
                            title="Edit template"
                            aria-label={`Edit ${template.name}`}
                            className="rounded-md p-1 text-[var(--fg-subtle)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTemplate(template)}
                            title="Delete template"
                            aria-label={`Delete ${template.name}`}
                            className="rounded-md p-1 text-[var(--fg-subtle)] transition-colors hover:bg-[var(--surface-muted)] hover:text-red-500"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </>
                      ) : null}
                    </div>
                  </div>

                  {/* Card Metadata & Quiet Hover-Reveal Action */}
                  <div className="relative flex flex-1 flex-col justify-between px-3.5 py-3">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span
                          aria-hidden="true"
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`}
                        />
                        <h2 className="truncate text-[13px] font-semibold tracking-tight text-[var(--fg)]">
                          {template.name}
                        </h2>
                        {isStarred ? (
                          <Star
                            className="ml-auto h-3 w-3 shrink-0 text-amber-500"
                            fill="currentColor"
                          />
                        ) : null}
                      </div>
                      <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-[var(--fg-muted)]">
                        {template.summary}
                      </p>
                    </div>

                    <div
                      className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border)]/70 pt-2.5"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onPreviewTemplate(template)}
                        className="inline-flex min-h-8 items-center gap-1 rounded-md px-1.5 text-[11px] font-medium text-[var(--fg-subtle)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
                      >
                        <Eye className="h-3 w-3" />
                        <span>Preview</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onUseTemplate(template)}
                        className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-[11px] font-medium text-[var(--fg)] transition-all hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] sm:group-hover:border-[var(--accent)] sm:group-hover:bg-[var(--accent)] sm:group-hover:text-[var(--accent-fg)]"
                      >
                        <span>Use template</span>
                        <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          /* Clean Editorial Index List View */
          <div className="divide-y divide-[var(--border)] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)]">
            {filteredTemplates.map((template) => {
              const isStarred = starredIds.includes(template.id);
              const dotClass =
                CATEGORY_DOT[template.isCustom ? "saved" : template.category] ??
                "bg-zinc-400";
              return (
                <div
                  key={template.id}
                  onClick={() => onPreviewTemplate(template)}
                  onDoubleClick={() => onUseTemplate(template)}
                  className="group flex cursor-pointer items-center gap-3 px-3.5 py-2.5 transition-colors hover:bg-[var(--surface)]"
                >
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 shrink-0 rounded-full ${dotClass}`}
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-xs font-semibold text-[var(--fg)]">
                        {template.name}
                      </span>
                      <span className="hidden shrink-0 text-[10px] capitalize text-[var(--fg-subtle)] sm:inline">
                        {template.isCustom ? "Saved" : template.category}
                      </span>
                    </div>
                    <p className="truncate text-[11px] text-[var(--fg-muted)]">
                      {template.draft.subject}
                    </p>
                  </div>

                  <div
                    className="flex shrink-0 items-center gap-1"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleStar(template.id)}
                      aria-label={`${isStarred ? "Unstar" : "Star"} ${template.name}`}
                      className={`rounded-md p-1.5 transition-colors hover:bg-[var(--surface-muted)] ${
                        isStarred
                          ? "text-amber-500"
                          : "text-[var(--fg-subtle)] hover:text-[var(--fg)]"
                      }`}
                    >
                      <Star
                        className="h-3.5 w-3.5"
                        fill={isStarred ? "currentColor" : "none"}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateTemplate(template)}
                      title="Duplicate to Saved"
                      aria-label={`Duplicate ${template.name}`}
                      className="hidden rounded-md p-1.5 text-[var(--fg-subtle)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--fg)] sm:inline-flex"
                    >
                      <CopyPlus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onUseTemplate(template)}
                      className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[11px] font-medium text-[var(--fg)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
                    >
                      <span>Use</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
