# Beta-Portfolio Folder Rules

## Strictly Read-Only Reference Folders

The following directory inside `c:\GITHUB\beta-portfolio` (and all three subfolders inside it) is **strictly read-only reference material** and MUST NEVER be altered:

- `c:\GITHUB\beta-portfolio\refrence-only`
  1. `c:\GITHUB\beta-portfolio\refrence-only\biolerplate-read only`
  2. `c:\GITHUB\beta-portfolio\refrence-only\refrence-template-read-only`
  3. `c:\GITHUB\beta-portfolio\refrence-only\source`
- `c:\GITHUB\gaurav-webdev-portfolio\source-read-only` (local-only, gitignored source of old code)

### Mandatory Constraints
- **No Modifications**: Never edit, overwrite, append, format, or refactor any file inside these folders.
- **No Additions or Deletions**: Never create new files/folders, move, rename, or delete anything inside these folders.
- **No Build/Install Artifacts**: Never run `npm install`, `npm run build`, `next build`, or any command that writes `node_modules`, `.next`, or lockfiles inside these folders.
- **Reference Only**: Only read from these folders to inspect code, structure, patterns, or assets, and place any new work outside of them (as directed by the user).

## Footer & Responsive UI Standards

All UI/UX changes in `beta-portfolio` must remain responsive across all screen sizes (`320px` mobile, tablet, and desktop) with `min-w-0` / `overflow-hidden` guards so no dynamic state or typography overflows its container:

1. **Slim Footer Version Capsule (`src/components/update-control.tsx`)**:
   - Keep the slim `WEBSITE VERSION` / `V0.0.1` capsule strictly in the middle of `#footer .footer__legal` (not in the top navbar, and with no `Check updates` button).
   - Use `SpotlightCard` (`w-fit min-w-0 max-w-full rounded-full p-0.5`) and `.update-pill` (`h-6 w-full min-w-0 max-w-full gap-2.5 overflow-hidden rounded-full px-2.5 text-[10.5px]`).
   - Constrain all dynamic OTA stage transitions (`checking`, `available`, `downloading`, `verifying`, `queued`, `patching`, `installing`, `restarting`, `up-to-date`, error/standby) inside the same capsule with `shrink-0` on `.ver-slot`, `min-w-0 truncate` on `.status-slot`, and `inset-x-2 bottom-0 rounded-full` on the download progress track.

2. **Responsive Footer Legal Bar (`src/app/globals.css`)**:
   - Below `960px`: stacked centered flex column (`gap: 14px`, `margin-top: 24px`, `padding-top: 20px`) with `#footer .footer__legal-ota` set to `width: auto; min-width: 0; max-width: 100%`.
   - At `>= 960px`: `grid-template-columns: 1fr auto 1fr` with `min-width: 0` on all tracks so copyright, center capsule, and subview links stay balanced without overflow.

3. **Responsive Footer Wordmark (`#footer .footer__mark` in `src/app/globals.css`)**:
   - Set `container-type: inline-size` on `#footer` and center `#footer .footer__mark` (`width: 100%; text-align: center;`) with `letter-spacing: 0.015em`, `word-spacing: 0.14em`, and `font-size: calc(100cqw / (var(--len) * 0.76))` at `font-variation-settings: "wdth" 125` so `GAURAV PATIL` has clean letter separation (including `T I L`) and fits symmetrically across all viewports.

## GN Console Integration (`/gn` — Gaurav Newsletter)

Standalone `gn` has been merged directly into this repository and removed:

- **Routes:**
  - `/gn` (`src/app/gn/{layout.tsx,gn.css,page.tsx}`) — Scoped `[data-gn-scope]` Paper/Light/Dark themes, `JetBrains_Mono` font (`display: "block"`, `preload: true`), OpenGraph/Twitter SEO metadata, and zero-flash `<Script id="gn-lock-guard" strategy="beforeInteractive">`.
  - `/gn/unsubscribe` (`src/app/gn/unsubscribe/page.tsx`) — Safe 2-step read-only GET confirmation unsubscribe page.
  - `/terms` & `/privacy` (`src/app/{terms,privacy}/page.tsx`) — Canonical redirects to `/?view=terms` / `/?view=privacy` (preserving query params like `?focus=whatsapp`).
  - `/api/gn/*` — `auth/{send-otp,verify-otp,session,logout}`, `subscribers`, `subscribers/sync`, `issue`, `history`, `unsubscribe`.
- **Modules:**
  - `src/components/gn/*` (normalized to `motion/react`; includes `TemplateGallery`, `HistoryLog`, `SubscriberList`, `AboutGnModal`, `CosmicPoster`, `CooldownRing`, `GooeyOtpField`, `TemporalLoom`).
  - `src/lib/gn/*` (pure Web APIs + `fetch` + `crypto.subtle`; reuses `src/lib/utils.ts`; leaves `src/lib/newsletter/auto-bind.ts` untouched).
- **Network-Adaptive & Free-Quota Safety:**
  - `src/lib/gn/adaptive-engine.ts` chooses `static` / `lite` (0KB animated CSS `CosmicPoster` on phones/3G/2G/`Save-Data`) / `balanced` (`medium` 3D) / `ultra` (`high` 3D) with zero polling or speed-test requests.
  - `TemporalLoom` uses `powerPreference: "default"`, `256` cubemap (`128` low), `4`-octave fBM, and pauses on `visibilitychange` / reduced-motion to prevent Windows extended-monitor DWM stalls.
- **Security:**
  - Owner gate password stored strictly in `OWNER_GATE_PASSWORD` (Cloudflare secret); never in client bundles.
  - `POST /api/gn/auth/send-otp` enforces constant-time SHA-256 verification and **2-attempt exponential `20×` lockout** (`10m` → `200m` → `4000m`, capped `30d`) via Upstash Redis + `HttpOnly` `gn_gate_lock_until` cookie + `localStorage` mirror.
  - `429` responses omit timing/strike metadata; `CooldownRing` uses `hideTime` (`Lock` icon + `LOCKED`).
  - All `/api/gn/*` routes send `Cache-Control: private, no-store, max-age=0`.
- **Live Cloudflare Secrets Synced (15 keys — names only):**
  - `OWNER_GATE_PASSWORD`, `ADMIN_EMAIL`, `ADMIN_SESSION_TTL_HOURS`, `APP_URL`, `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME`, `RESEND_API_KEY`, `FIREBASE_DATABASE_URL`, `FIREBASE_ADMIN_CLIENT_EMAIL`, `FIREBASE_ADMIN_PRIVATE_KEY`, `FIREBASE_ADMIN_PROJECT_ID`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `RESUME_SESSION_SECRET`.

## SEO & Metadata Sync Standards

- **Shared helper:** `src/lib/seo/portfolio-seo.ts` (`buildRouteMetadata`, `buildHomeJsonLd`, `buildProjectsJsonLd`, `buildGnJsonLd`).
- **Static assets:** `public/og-image.png` (`1200×630` wide studio OpenGraph banner) and `public/brand/gp-avatar-512.png` (`512×512` portrait avatar).
- **Crawl files:** Static prerendered `src/app/robots.ts` and `src/app/sitemap.ts` (`force-static`, zero Worker burn per crawl).
- **Indexing:** Public routes (`/`, `/projects`, `/resume`, `/contact-portal`, `/gn`, `/terms`, `/privacy`) are `index, follow`; private routes (`/admin/*`, `/gn/unsubscribe`, `/email-studio`, `/api/*`) are `noindex, nofollow`.

## Cloudflare Workers Deployment Config

- **Worker name:** `gaurav-webdev-portfolio`
- **Git repository:** `AspiringWebGaurav/gaurav-webdev-portfolio`
- **Production branch:** `main`
- **Root directory:** `/`
- **Build command:** `npx @opennextjs/cloudflare build` *(matches `npm run build:cf` in `package.json`; run on Cloudflare CI / Linux / WSL since Windows hits `EPERM` symlink error on `node-domexception`)*
- **Deploy command:** `npx wrangler deploy`
- **Disable builds:** `OFF` (auto-deploy enabled on `main`)
- **Runtime secrets note:** Keep Turnstile (`NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY`, `CLOUDFLARE_TURNSTILE_SECRET_KEY`) in **Workers & Pages → `gaurav-webdev-portfolio` → Settings → Variables and Secrets** (Runtime, with secret key set as **Secret**).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
