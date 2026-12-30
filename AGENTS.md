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

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
