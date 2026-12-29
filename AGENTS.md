# Repository instructions

This file is the single source of truth for agents working in `nosabecom/churchwebsite`. Keep it concise and factual; deep technical specs live in `docs/`.

## Monorepo map

- `apps/churchmain` — RCCG Cornerstone Assembly Saskatoon (`rccgcornerstonesk.ca`), Astro 7 static site with Sanity sermons/newsletters and BreezeChMS giving/forms.
- `apps/womanexcel` — Cornerstone Excellent Women / Woman Excel (`womanexcel.com`), Astro 7 static site with Vercel serverless forms (`apps/womanexcel/api/`) and Sanity newsletters.
- `apps/studio` — Shared Sanity Studio (`qd5xjyx2`, `development` and `production` datasets).
- `packages/ui` — Shared UI components.
- `packages/newsletters` — Shared Sanity client and newsletter helpers.
- `packages/sermon-pipeline` — Automated YouTube sermon ingestion, transcript extraction, and speaker voice attribution.
- `functions/route-site-deploy` — Sanity Blueprint function routing site deploy webhooks.
- Reference docs (read when working in that area): `docs/sanity-foundation.md`, `docs/newsletter-deployments.md`, `docs/giving-architecture.md`, `docs/sermon-automation.md`, `docs/secrets-1password.md`, `SECURITY.md`.

## Tooling and verification

- **Package manager:** `pnpm` only (`pnpm@12.30.1`, Node `26.x`). Never use `npm` or `yarn`.
- **TypeScript pin:** `apps/churchmain`, `apps/womanexcel`, and `apps/studio` stay on `typescript@6.0.3` because `astro check` and Studio's ESLint stack do not support TypeScript 7 yet.
- **Checks before opening a PR:**
  - `pnpm build:churchmain` / `pnpm build:womanexcel` (runs `astro check`, unit tests, and `astro build`).
  - `pnpm verify:routes` (verifies static routes and internal links across both built `dist/` folders; requires clean builds without a custom `--base`).
  - `pnpm typegen:check` whenever Sanity schemas or GROQ queries change.
  - `pnpm sermons:test` whenever `packages/sermon-pipeline` changes.
- **Visual verification:** For visible UI or image changes, check rendered screenshots at both desktop (`1280px`+) and mobile (`390px`) viewports before opening a PR.

## Code comments and cleanliness

- **Comments explain *why*, never *what*.** Do not narrate obvious code or leave change history that belongs in `git log`.
- **Delete stale or redundant comments** whenever you edit a file. An outdated comment is worse than no comment because it misleads both humans and agents.
- Keep comments short and reserve them for non-obvious constraints, domain rules, deliberate backwards compatibility (e.g. legacy redirects), or subtle framing/layout gotchas.

## Church branding, copy, and media

- **Official ministry names (Canadian English):**
  - **Cornerstone Excellent Women** — Women's Ministry (`Sisters Circle` is **Quarterly**; `Prayer Meeting` is **Mondays at 6:00 PM** via WhatsApp call).
  - **Men of Valour** — Men's Ministry (spelled `Valour` with a `u`, never `Men of Purpose`).
  - **Cornerstone Kingdom Kids** — Children's Ministry (never `Cornerstone Kids`).
  - **David Generation** — Youths & Teenagers (never `Next Generation` as a ministry label).
- **Official contact email:** `connect@rccgcornerstonesk.ca` (outbound form mail sent via Nightmail from `alerts@rccgcornerstonesk.ca`). Never use the nonexistent `@rccgcornerstoneassembly.com` domain.
- **Photos and galleries:** Visually inspect every photo at desktop and mobile aspect ratios before committing. Crop out empty chairs, room clutter, and awkward edges so faces stay clear. Keep `/conference/2025` archive assets intact unless explicitly asked to change them.

## Branches, Sanity, and Vercel deployments

- Development merges via PR into `main`.
- `production` is the shared monorepo production branch, promoted from `main` via a release PR.
- **Never change a Vercel project's Production Branch or deploy to a live custom domain (`womanexcel.com`, `rccgcornerstonesk.ca`) without explicit user authorization.**
- Keep `ENABLE_EXPERIMENTAL_COREPACK=1` enabled on Vercel projects so Vercel reads the pnpm 12 lockfile.
- Sanity `qd5xjyx2/production` is intentionally public on Sanity's Free tier (no read token is required for static production builds). Never prefix secrets, write tokens, or API keys with `PUBLIC_` or `SANITY_STUDIO_`.

## Pull requests

- Follow `.github/pull_request_template.md` strictly; never open PRs as drafts.
- Write clean, plain-English descriptions explaining the problem, what changed, and how it was verified. Add a closing line noting which model created the PR.
- Attach screenshots for visible UI changes using `gh pr create/edit --attach` with `--body-file`.

## Merging pull requests

When the user authorizes merging a pull request, validate the change and check CI results, then use `gh pr merge --squash --admin` to merge it. The `--admin` flag is the user's preferred merge method for this repository.

## Reverting pull requests

When the user asks to revert a pull request, use GitHub's native Revert flow on the merged pull request to create a dedicated revert pull request. Do not substitute a local `git revert` or combine the revert with replacement changes. Keep any requested follow-up changes in a separate pull request. If GitHub's Revert flow is unavailable, explain the blocker before using a different approach.

## Issue tracking

Track all issues, tasks, and follow-ups for this repository exclusively in Linear (team `RCC`, accessed via Executor MCP `tools.linear.mcp.*` when not attached directly). Never open GitHub Issues (`gh issue create`); GitHub Issues are disabled on this repository.

## Windows shell quoting

Avoid nested shell commands for file deletion, especially PowerShell → cmd /c → rmdir. Use PowerShell's Remove-Item -LiteralPath with a single-quoted path or a path variable.

PowerShell does not use backslash to escape quotes. Never use \" as a PowerShell quote escape. Do not interpolate deletion paths into command strings that another shell will parse.
