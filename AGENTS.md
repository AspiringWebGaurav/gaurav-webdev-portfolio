# Project Development Rules

## 1. Token Preservation & Verification Policy
- **DO NOT run `tsc`, `npm run lint`, `npm run build`, or automated test suites (Playwright/Jest) after making edits.**
- Only run lint, build, typecheck, or test commands when the user explicitly requests it.
- Keep agent responses concise, focused, and token-efficient.

## 2. Dev Server & Port Ownership
- The user owns `http://localhost:3000` and runs their own local dev server.
- The assistant must NOT start lingering background servers. Any temporary process must be terminated immediately.

## 3. Local-Only Development & Privacy
- All testing and development remain 100% local.
- Never push to GitHub or trigger remote deployment without explicit confirmation.
- Keep recruiter secrets strictly isolated in local environment variables.

## 4. Pure Subdomain Architecture (Local & Production)
- Strictly enforce pure subdomain routing across both local development and production.
- NEVER serve or leave portal routes on path prefixes (e.g. `localhost:3000/apps` or `gauravpatil.site/apps`).
- In local development, all apps and services MUST resolve and redirect to their respective `*.localhost:3000` addresses:
  - Apps Hub: `http://apps.localhost:3000` (`apps.gauravpatil.site`)
  - Downex: `http://downex.apps.localhost:3000` (`downex.apps.gauravpatil.site`)
  - Send2Me: `http://s2m.apps.localhost:3000` (`s2m.apps.gauravpatil.site`)
  - CP Engine: `http://cp.apps.localhost:3000` (`cp.apps.gauravpatil.site`)
  - ScheduleMe: `http://sm.apps.localhost:3000` (`sm.apps.gauravpatil.site`)
  - GPN Notes: `http://gpn.apps.localhost:3000` (`gpn.apps.gauravpatil.site`)
  - Services Hub: `http://services.localhost:3000` (`services.gauravpatil.site`)
  - Resume Portal: `http://resume.services.localhost:3000` (`resume.services.localhost` / `resume.services.gauravpatil.site`)
  - Talk Command Hub: `http://talk.services.localhost:3000` (`talk.services.gauravpatil.site`)
  - Recruiter Portal: `http://contact.services.localhost:3000` (`contact.services.gauravpatil.site`)
- Any request hitting path prefixes (`/apps`, `/services`, `/resume`, `/talk`, `/cp`, `/downex`, `/download`, `/sm`, `/gpn`, `/send2me`, `/s2m`, `/contact-portal`) on the root domain must immediately redirect (307 in dev, 301 in prod) to the proper subdomain URL.

## 5. Project & Ecosystem Directories Reference
- **Portfolio & Ecosystem Backend (`c:\GITHUB\gaurav-webdev-portfolio`)**:
  - `app/` — Next.js App Router pages, portals (`app/send2me/`, `app/downex/`, `app/cp/`, `app/sm/`, `app/gpn/`, `app/apps/`), and API route handlers (`app/api/`).
  - `app/api/send2me/` & `app/api/downex/` — Desktop client attestation & SSE endpoints (`stream/[hwid]/route.ts`, `attest/route.ts`, OTP auth).
  - `app/api/admin/` — Admin session, machine management, directive dispatch, notices, and admin SSE stream endpoints.
  - `lib/ecosystem/` — Shared real-time SSE hub (`sse-hub.ts`), route handlers (`handlers.ts`), app config (`app-admin.ts`), and admin UI config (`admin-ui-config.ts`).
  - `lib/admin/` & `lib/dal/` — Firebase Admin initialization (`firebase-admin.ts`), RTDB data source (`datasource/rtdb.ts`), auth, and DAL repositories.
  - `components/` — Reusable UI components (`components/apps/`, `components/admin/`, `components/portfolio/`, etc.).
  - `middleware.ts` — Edge subdomain routing, canonical redirects, AI markdown negotiation, and `/admin` gatekeeping.
- **Sibling Workspace Repositories**:
  - `c:\GITHUB\send2me-rust-app` — Send2Me desktop/core Rust + Tauri workspace (`apps/desktop`, `crates/`).
  - `c:\GITHUB\downex` — Downex desktop Rust + Tauri workspace (`src-tauri/`, `src/`).
  - `c:\GITHUB\cp`, `c:\GITHUB\scheduleme`, `c:\GITHUB\gpn`, `c:\GITHUB\gphost`, `c:\GITHUB\all-base-app` — Companion ecosystem apps, release/storage host, and immutable base installers.

## 6. Vercel Fluid Compute & Event-Based Architecture Rule (Zero CPU Burn)
- **Strictly Event-Based & Silent (No Dumb Polling or Short SSE Reconnect Storms)**:
  - Never implement client/server `setInterval` polling where native events or SSE can push state silently.
  - On Vercel Hobby Fluid Compute SSE routes (`app/api/*/stream/**/route.ts`), always configure `export const maxDuration = 300;` (the Hobby Fluid Compute ceiling) and pair with long rotation in `lib/ecosystem/sse-hub.ts` (`STREAM_ROTATE_MS = 275_000`, `KEEPALIVE_INTERVAL_MS = 95_000`, `retry: 15000`/`10000`). **Never** revert to short `52s`–`60s` rotations that cause continuous reconnect churn and Fluid Active CPU burn.
- **Shared Listener Multiplexing & Presence Debounce (`lib/ecosystem/sse-hub.ts`)**:
  - Keep `sharedChannels` lingering for `CHANNEL_LINGER_MS` (`30_000ms`) after the last subscriber disconnects before calling `ref.off()` so reconnecting clients reuse warm Firebase RTDB listeners and cached serialized snapshots with zero redundant RTDB reads or JSON normalization.
  - Debounce RTDB presence `once("value")` / `update(...)` checks in memory (`PRESENCE_STALE_MS = 600_000`) so routine SSE rotations skip database round-trips when the client IP and connection state are unchanged.
  - Pause Admin UI SSE connections when the browser tab is hidden (`document.visibilityState === "hidden"`).
- **Direct CDN / Object Storage for Binaries**:
  - Never stream installers or OTA `.bin` payloads through Vercel Node.js functions; always resolve/redirect (`307`) to Cloudflare R2 / Global CDN so Vercel bandwidth and Fluid CPU remain near zero.

## 7. Fresh Clone & Encrypted Vault Decrypt Directive (`portfolio-vault.enc`)
- On a fresh clone, check whether `.env.local` exists. If missing, **do NOT invent placeholder `.env` values** — immediately tell the user: *"Vault detected (`portfolio-vault.enc`). Enter your vault password to unlock the workspace."*
- Run `node scripts/vault.mjs unpack --pass "<password>"` only with the password the user provides (never guess). If decryption fails, relay the vault defense response (`"Nice try... go get a life."` on Attempt 1/2; `"Nice try, hacker... go get a life."` if Attempt 2/2 scrambles the vault).
- Whenever `.env*`, `run-local.bat`, `.local/`, `scripts/`, or `AGENTS.md` change locally, re-pack via `npm run vault:pack`.


