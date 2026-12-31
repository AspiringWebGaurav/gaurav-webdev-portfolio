import type { NewsletterDraft } from "@/lib/gn/email-template";

export type TemplateCategory =
  | "welcome"
  | "release"
  | "digest"
  | "personal"
  | "engineering"
  | "design"
  | "growth"
  | "community"
  | "career"
  | "security"
  | "ops"
  | "seasonal";

export interface NewsletterTemplate {
  id: string;
  name: string;
  summary: string;
  category: TemplateCategory;
  draft: Pick<
    NewsletterDraft,
    "subject" | "previewText" | "body" | "ctaLabel" | "ctaUrl"
  >;
  isCustom?: boolean;
}

export const TEMPLATE_CATEGORIES: { id: "all" | TemplateCategory; label: string }[] = [
  { id: "all", label: "All" },
  { id: "welcome", label: "Welcome" },
  { id: "release", label: "Release" },
  { id: "digest", label: "Digest" },
  { id: "personal", label: "Personal" },
  { id: "engineering", label: "Engineering" },
  { id: "design", label: "Design" },
  { id: "growth", label: "Growth" },
  { id: "community", label: "Community" },
  { id: "career", label: "Career" },
  { id: "security", label: "Security" },
  { id: "ops", label: "Ops" },
  { id: "seasonal", label: "Seasonal" },
];
