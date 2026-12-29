/**
 * Unified Portfolio Data Repository with D1-first loading and automatic
 * static fallback to `src/data/portfolio.ts` and `src/data/legal-docs.ts`.
 */

import { cache } from "react";
import {
  ECOSYSTEM_APPS,
  EXPERIENCE_ROWS,
  FEATURED_SYSTEMS,
  PUBLISHED_CATALOG,
  SITE_META,
  CLIENT_VOICES,
  type CatalogEntry,
  type ClientVoice,
  type EcosystemAppItem,
  type ExperienceRow,
  type FeaturedSystem,
} from "@/data/portfolio";
import { LEGAL_DOCS, type LegalDocConfig, type SubViewId } from "@/data/legal-docs";
import { getD1Database, type D1DatabaseLike } from "./d1";

export type ProjectCategoryType = "featured" | "desktop" | "catalog";

export interface SiteSettingsData {
  name: string;
  role: string;
  tagline: string;
  domain: string;
  email: string;
  directEmail: string;
  githubUrl: string;
  linkedinUrl: string;
  appsDirectoryUrl: string;
  resumePortalUrl: string;
  contactPortalUrl: string;
  supportCoffeeUrl: string;
  ogImage: string;
  logo: string;
  version: string;
  copyright: string;
  seoTitle: string;
  seoDescription: string;
}

export interface PortfolioDataBundle {
  source: "d1" | "static" | "hybrid";
  featuredSystems: FeaturedSystem[];
  ecosystemApps: EcosystemAppItem[];
  publishedCatalog: CatalogEntry[];
  experienceRows: ExperienceRow[];
  clientVoices: ClientVoice[];
  siteSettings: SiteSettingsData;
  legalDocs: Record<Exclude<SubViewId, "steps">, LegalDocConfig>;
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsData = {
  ...SITE_META,
  seoTitle: "Gaurav Patil — Full Stack & Systems Engineer",
  seoDescription:
    "Full Stack Software Engineer & Systems Developer building fast Next.js web platforms, native Rust & Tauri desktop utilities, and reliable cloud backends.",
};

function safeParseJson<T>(raw: string | null | undefined): T | null {
  if (!raw || typeof raw !== "string") return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export const loadPortfolioData = cache(async (): Promise<PortfolioDataBundle> => {
  const db = await getD1Database();
  if (!db) {
    return {
      source: "static",
      featuredSystems: FEATURED_SYSTEMS,
      ecosystemApps: ECOSYSTEM_APPS,
      publishedCatalog: PUBLISHED_CATALOG,
      experienceRows: EXPERIENCE_ROWS,
      clientVoices: CLIENT_VOICES,
      siteSettings: DEFAULT_SITE_SETTINGS,
      legalDocs: LEGAL_DOCS,
    };
  }

  let d1Hits = 0;
  let staticFallbacks = 0;

  let featuredSystems = FEATURED_SYSTEMS;
  let ecosystemApps = ECOSYSTEM_APPS;
  let publishedCatalog = PUBLISHED_CATALOG;
  let experienceRows = EXPERIENCE_ROWS;
  let clientVoices = CLIENT_VOICES;
  let siteSettings = DEFAULT_SITE_SETTINGS;
  const legalDocs: Record<Exclude<SubViewId, "steps">, LegalDocConfig> = {
    terms: LEGAL_DOCS.terms,
    privacy: LEGAL_DOCS.privacy,
    security: LEGAL_DOCS.security,
    aup: LEGAL_DOCS.aup,
  };

  try {
    const [projRes, expRes, voiceRes, settingsRes, legalRes] = await Promise.allSettled([
      db
        .prepare(
          `SELECT category_type, payload_json FROM projects
           WHERE published = 1
           ORDER BY sort_order ASC, id ASC`
        )
        .all<{ category_type: ProjectCategoryType; payload_json: string }>(),
      db
        .prepare(
          `SELECT payload_json FROM experiences
           WHERE published = 1
           ORDER BY sort_order ASC, id ASC`
        )
        .all<{ payload_json: string }>(),
      db
        .prepare(
          `SELECT payload_json FROM testimonials
           WHERE published = 1
           ORDER BY sort_order ASC, id ASC`
        )
        .all<{ payload_json: string }>(),
      db
        .prepare(`SELECT value_json FROM site_settings WHERE setting_key = 'site_meta'`)
        .first<{ value_json: string }>(),
      db
        .prepare(`SELECT id, payload_json FROM legal_docs`)
        .all<{ id: Exclude<SubViewId, "steps">; payload_json: string }>(),
    ]);

    if (projRes.status === "fulfilled" && projRes.value.results?.length) {
      const f: FeaturedSystem[] = [];
      const d: EcosystemAppItem[] = [];
      const c: CatalogEntry[] = [];
      for (const row of projRes.value.results) {
        if (row.category_type === "featured") {
          const parsed = safeParseJson<FeaturedSystem>(row.payload_json);
          if (parsed?.id && parsed?.title) f.push(parsed);
        } else if (row.category_type === "desktop") {
          const parsed = safeParseJson<EcosystemAppItem>(row.payload_json);
          if (parsed?.id && parsed?.name) d.push(parsed);
        } else if (row.category_type === "catalog") {
          const parsed = safeParseJson<CatalogEntry>(row.payload_json);
          if (parsed?.id && parsed?.name) c.push(parsed);
        }
      }
      if (f.length > 0) {
        featuredSystems = f;
        d1Hits += 1;
      } else {
        staticFallbacks += 1;
      }
      if (d.length > 0) {
        ecosystemApps = d;
        d1Hits += 1;
      } else {
        staticFallbacks += 1;
      }
      if (c.length > 0) {
        publishedCatalog = c;
        d1Hits += 1;
      } else {
        staticFallbacks += 1;
      }
    } else {
      staticFallbacks += 3;
    }

    if (expRes.status === "fulfilled" && expRes.value.results?.length) {
      const parsedRows = expRes.value.results
        .map((r) => safeParseJson<ExperienceRow>(r.payload_json))
        .filter((x): x is ExperienceRow => Boolean(x?.id && x?.firstHalf));
      if (parsedRows.length > 0) {
        experienceRows = parsedRows;
        d1Hits += 1;
      } else {
        staticFallbacks += 1;
      }
    } else {
      staticFallbacks += 1;
    }

    if (voiceRes.status === "fulfilled" && voiceRes.value.results?.length) {
      const parsedRows = voiceRes.value.results
        .map((r) => safeParseJson<ClientVoice>(r.payload_json))
        .filter((x): x is ClientVoice => Boolean(x?.id && x?.quote));
      if (parsedRows.length > 0) {
        clientVoices = parsedRows;
        d1Hits += 1;
      } else {
        staticFallbacks += 1;
      }
    } else {
      staticFallbacks += 1;
    }

    if (settingsRes.status === "fulfilled" && settingsRes.value?.value_json) {
      const parsed = safeParseJson<Partial<SiteSettingsData>>(settingsRes.value.value_json);
      if (parsed) {
        siteSettings = { ...DEFAULT_SITE_SETTINGS, ...parsed };
        d1Hits += 1;
      } else {
        staticFallbacks += 1;
      }
    } else {
      staticFallbacks += 1;
    }

    if (legalRes.status === "fulfilled" && legalRes.value.results?.length) {
      let legalHit = false;
      for (const row of legalRes.value.results) {
        const parsed = safeParseJson<LegalDocConfig>(row.payload_json);
        if (parsed && row.id in legalDocs) {
          legalDocs[row.id] = parsed;
          legalHit = true;
        }
      }
      if (legalHit) d1Hits += 1;
      else staticFallbacks += 1;
    } else {
      staticFallbacks += 1;
    }
  } catch {
    return {
      source: "static",
      featuredSystems: FEATURED_SYSTEMS,
      ecosystemApps: ECOSYSTEM_APPS,
      publishedCatalog: PUBLISHED_CATALOG,
      experienceRows: EXPERIENCE_ROWS,
      clientVoices: CLIENT_VOICES,
      siteSettings: DEFAULT_SITE_SETTINGS,
      legalDocs: LEGAL_DOCS,
    };
  }

  const source: PortfolioDataBundle["source"] =
    d1Hits === 0 ? "static" : staticFallbacks === 0 ? "d1" : "hybrid";

  return {
    source,
    featuredSystems,
    ecosystemApps,
    publishedCatalog,
    experienceRows,
    clientVoices,
    siteSettings,
    legalDocs,
  };
});

export async function saveContactInquiryToD1(input: {
  id: string;
  name: string;
  email: string;
  topic: string;
  brief: string;
  clientIp: string;
  delivered: boolean;
  ownerEmailSent: boolean;
  autoReplySent: boolean;
  provider: string;
  ownerMessageId?: string;
  autoReplyMessageId?: string;
}): Promise<boolean> {
  const db = await getD1Database();
  if (!db) return false;
  const now = new Date().toISOString();
  try {
    await db
      .prepare(
        `INSERT INTO inquiries (
          id, name, email, topic, brief, client_ip, status,
          delivered, owner_email_sent, auto_reply_sent, provider,
          owner_message_id, auto_reply_message_id, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'new', ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        input.id,
        input.name,
        input.email,
        input.topic,
        input.brief,
        input.clientIp,
        input.delivered ? 1 : 0,
        input.ownerEmailSent ? 1 : 0,
        input.autoReplySent ? 1 : 0,
        input.provider,
        input.ownerMessageId ?? null,
        input.autoReplyMessageId ?? null,
        now,
        now
      )
      .run();
    return true;
  } catch {
    return false;
  }
}

export async function seedStaticDefaultsToD1(db: D1DatabaseLike): Promise<{
  projects: number;
  experiences: number;
  testimonials: number;
  legalDocs: number;
}> {
  const now = new Date().toISOString();
  const stmts = [];

  FEATURED_SYSTEMS.forEach((item, idx) => {
    stmts.push(
      db
        .prepare(
          `INSERT OR REPLACE INTO projects (id, category_type, slug, title, sort_order, published, payload_json, updated_at)
           VALUES (?, 'featured', ?, ?, ?, 1, ?, ?)`
        )
        .bind(item.id, item.slug, item.title, idx, JSON.stringify(item), now)
    );
  });

  ECOSYSTEM_APPS.forEach((item, idx) => {
    stmts.push(
      db
        .prepare(
          `INSERT OR REPLACE INTO projects (id, category_type, slug, title, sort_order, published, payload_json, updated_at)
           VALUES (?, 'desktop', ?, ?, ?, 1, ?, ?)`
        )
        .bind(item.id, item.slug, item.name, idx, JSON.stringify(item), now)
    );
  });

  PUBLISHED_CATALOG.forEach((item, idx) => {
    stmts.push(
      db
        .prepare(
          `INSERT OR REPLACE INTO projects (id, category_type, slug, title, sort_order, published, payload_json, updated_at)
           VALUES (?, 'catalog', ?, ?, ?, 1, ?, ?)`
        )
        .bind(item.id, item.id, item.name, idx, JSON.stringify(item), now)
    );
  });

  EXPERIENCE_ROWS.forEach((item, idx) => {
    stmts.push(
      db
        .prepare(
          `INSERT OR REPLACE INTO experiences (id, sort_order, published, payload_json, updated_at)
           VALUES (?, ?, 1, ?, ?)`
        )
        .bind(item.id, idx, JSON.stringify(item), now)
    );
  });

  CLIENT_VOICES.forEach((item, idx) => {
    stmts.push(
      db
        .prepare(
          `INSERT OR REPLACE INTO testimonials (id, sort_order, published, payload_json, updated_at)
           VALUES (?, ?, 1, ?, ?)`
        )
        .bind(item.id, idx, JSON.stringify(item), now)
    );
  });

  stmts.push(
    db
      .prepare(
        `INSERT OR REPLACE INTO site_settings (setting_key, value_json, updated_at)
         VALUES ('site_meta', ?, ?)`
      )
      .bind(JSON.stringify(DEFAULT_SITE_SETTINGS), now)
  );

  (Object.keys(LEGAL_DOCS) as Array<Exclude<SubViewId, "steps">>).forEach((docId) => {
    stmts.push(
      db
        .prepare(
          `INSERT OR REPLACE INTO legal_docs (id, payload_json, updated_at)
           VALUES (?, ?, ?)`
        )
        .bind(docId, JSON.stringify(LEGAL_DOCS[docId]), now)
    );
  });

  await db.batch(stmts);

  return {
    projects: FEATURED_SYSTEMS.length + ECOSYSTEM_APPS.length + PUBLISHED_CATALOG.length,
    experiences: EXPERIENCE_ROWS.length,
    testimonials: CLIENT_VOICES.length,
    legalDocs: Object.keys(LEGAL_DOCS).length,
  };
}
