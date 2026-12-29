-- Cloudflare D1 Schema for beta-portfolio (Cloudflare Workers + OpenNext)
-- Apply locally:   npx wrangler d1 migrations apply beta-portfolio-db --local
-- Apply remotely:  npx wrangler d1 migrations apply beta-portfolio-db --remote

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  category_type TEXT NOT NULL CHECK (category_type IN ('featured', 'desktop', 'catalog')),
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  payload_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_projects_type_order
  ON projects (category_type, published, sort_order, id);

CREATE TABLE IF NOT EXISTS experiences (
  id TEXT PRIMARY KEY,
  sort_order INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  payload_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_experiences_order
  ON experiences (published, sort_order, id);

CREATE TABLE IF NOT EXISTS testimonials (
  id TEXT PRIMARY KEY,
  sort_order INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  payload_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_testimonials_order
  ON testimonials (published, sort_order, id);

CREATE TABLE IF NOT EXISTS inquiries (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  topic TEXT NOT NULL,
  brief TEXT NOT NULL,
  client_ip TEXT NOT NULL DEFAULT 'unknown',
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read', 'archived')),
  delivered INTEGER NOT NULL DEFAULT 0,
  owner_email_sent INTEGER NOT NULL DEFAULT 0,
  auto_reply_sent INTEGER NOT NULL DEFAULT 0,
  provider TEXT NOT NULL DEFAULT 'standby',
  owner_message_id TEXT,
  auto_reply_message_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_inquiries_created_at
  ON inquiries (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_inquiries_status
  ON inquiries (status, created_at DESC);

CREATE TABLE IF NOT EXISTS site_settings (
  setting_key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS legal_docs (
  id TEXT PRIMARY KEY CHECK (id IN ('terms', 'privacy', 'security', 'aup')),
  payload_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS contact_rate_limits (
  bucket_key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  last_at INTEGER NOT NULL,
  reset_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_contact_rate_limits_reset
  ON contact_rate_limits (reset_at);
