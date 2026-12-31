# GitHub & Cloudflare Pre-Push Checklist (`beta-portfolio`)

## 1. Domains & Subdomains to Configure on Cloudflare

### Core Portfolio (`gauravpatil.site`)
- `gauravpatil.site` — Main portfolio, `/projects`, `/admin`, `/api/*`, SEO canonical & OAuth callback
- `www.gauravpatil.site` — Redirect alias to `gauravpatil.site`
- `self.gauravpatil.site` — Personal profile origin (referenced in AI dossier)

### Services Subdomains (`*.services.gauravpatil.site`)
- `services.gauravpatil.site` — Services root origin
- `resume.services.gauravpatil.site` — Verified Resume Portal
- `contact.services.gauravpatil.site` — Contact Gateway / Recruiter Portal
- `talk.services.gauravpatil.site` — Live chat / Talk portal origin

### App Portals (`*.apps.gauravpatil.site`)
- `apps.gauravpatil.site` — Apps hub origin
- `downex.apps.gauravpatil.site` — Downex portal (referenced in Google OAuth `returnTo`)
- `s2m.apps.gauravpatil.site` — Send2Me portal (referenced in Google OAuth `returnTo`)
- `cp.apps.gauravpatil.site` — CP Engine portal
- `ble.apps.gauravpatil.site` — BLE portal
- `sm.apps.gauravpatil.site` — ScheduleMe portal
- `gpn.apps.gauravpatil.site` — GPN portal

### External Companion Domains
- `gpops.eu.cc` — GPOPS Apps Directory (`/apps/*`)
- `send2me.eu.cc` — Send2Me Web P2P app
- `gphost.eu.cc` — Direct binary download host (`/raw/*`)
- `coffee.patilgaurav.cv` — Support / Buy Me a Coffee (**fix or redirect**: returned Vercel `404 DEPLOYMENT_NOT_FOUND`)

---

## 2. GitHub Pre-Push Checks
- Confirm `.env.local` and `.env.cloudflare` are **NOT** staged (`git status` / `git check-ignore`).
- Confirm `.open-next/` and `.wrangler/` are ignored in `.gitignore`.
- Run:
  - `npm run typecheck`
  - `npm run lint`
  - `npm run audit:links`
  - `npm run build`
- Never commit secrets, service account JSON, or `refrence-only/` edits.

---

## 3. Cloudflare Deployment Checklist
- Copy all **60 live keys** from `.env.local` (including `OWNER_GATE_PASSWORD` for `/gn`) into **Cloudflare Dashboard → Workers & Pages → Settings → Variables and Secrets**. *(15 GN-critical secrets are already pushed live via `wrangler secret bulk`.)*
- Update `wrangler.jsonc` `database_id` if using D1 (`npx wrangler d1 create beta-portfolio-db`) and apply `migrations/0001_initial_schema.sql`.
- Update Google Cloud Console OAuth authorized redirect URIs:
  - `https://gauravpatil.site/api/admin/auth/callback`
  - Any active `*.apps.gauravpatil.site` origins
- Confirm **Cloudflare Turnstile** site key hostnames allowlist includes `gauravpatil.site` (and active subdomains).
- Build & deploy via **Cloudflare CI / Linux / WSL** (`npm run build:cf`) — Windows local builds hit `EPERM` symlink permissions on `node-domexception` (`scripts/shims/node-domexception`).
- After deploy, verify `curl -I` on static assets (`public/_headers` immutable caching) and sensitive API routes (`Cache-Control: private, no-store, max-age=0`).
