# RCCG Cornerstone Assembly — Church Website Monorepo

This monorepo powers the public web presence for **RCCG Cornerstone Assembly** in Saskatoon, Saskatchewan: the main church site (`rccgcornerstonesk.ca`), the women's ministry site (`womanexcel.com`), the shared Sanity Studio, and the automated YouTube sermon pipeline.

Think of this file as good defaults and hard-won guardrails for working cleanly here. Nosa's explicit instructions in a conversation always override defaults here.

## What we never compromise on

1. **Phone-first real-world polish.** Most members and church leaders review and browse these sites on phones first, then laptops. Every page, photo crop, navbar, and form has to feel effortless on both `390px` mobile and `1280px`+ desktop.
2. **Authentic church identity over generic slop.** Real church photography, accurate Saskatoon details, and exact ministry names matter. Never invent placeholder copy, fake schedules, or generic stock photography when real church media exists.
3. **Fast, simple static sites.** Both public sites are Astro static builds. Do not add unnecessary client JavaScript, heavy frameworks, or continuously repainting animations where clean HTML and CSS do the job.

## Ways to hurt yourself

1. **Touching live Vercel production without asking.** Never change a Vercel project's Production Branch, promote a deployment, or push to live custom domains (`womanexcel.com`, `rccgcornerstonesk.ca`) without explicit user authorization.
2. **Getting church names, spelling, or emails wrong.**
   - Use Canadian English (`Valour`, not `Valor`).
   - Official ministry names: **Cornerstone Excellent Women** (`Sisters Circle` is **Quarterly**; `Prayer Meeting` is **Mondays at 6:00 PM** via WhatsApp call), **Men of Valour** (never `Men of Purpose`), **Cornerstone Kingdom Kids** (never `Cornerstone Kids`), **David Generation** (never `Next Generation` as a ministry label).
   - Official contact email is `connect@rccgcornerstonesk.ca` (outbound form mail sends via Nightmail from `alerts@rccgcornerstonesk.ca`). Never use the nonexistent `@rccgcornerstoneassembly.com` domain.
3. **Exposing secrets or breaking public Sanity builds.** Never prefix API keys or write tokens with `PUBLIC_` or `SANITY_STUDIO_`. Sanity `qd5xjyx2/production` is intentionally public on Sanity's Free tier — production static builds do not require a read token.
4. **Shipping uninspected photo crops or breaking archives.** Never commit photos without viewing them at desktop and mobile aspect ratios. Crop out empty chairs, room clutter, and awkward edges so faces stay clear. Keep `/conference/2025` archive assets intact unless explicitly asked to change them.
5. **Upgrading TypeScript past `6.0.3` on Astro/Studio.** `apps/churchmain`, `apps/womanexcel`, and `apps/studio` stay pinned on `typescript@6.0.3` because `astro check` and Studio's ESLint stack do not support TypeScript 7 yet. Keep `ENABLE_EXPERIMENTAL_COREPACK=1` on Vercel projects so Vercel reads the `pnpm@12.30.1` lockfile.
6. **Windows PowerShell quoting traps.** Avoid nested shell commands for file deletion (especially `PowerShell → cmd /c → rmdir`); use `Remove-Item -LiteralPath` with a single-quoted path or variable. Never use `\"` as a PowerShell quote escape, and never interpolate deletion paths into command strings another shell will parse.

## Hit every surface

The most common bug in this repo is fixing one spot and missing a duplicate reference elsewhere. Before calling a change done, check every affected surface:

- **All viewports:** Check desktop (`1280px`+), tablet/narrow (`460px`–`820px` when touching navbars or grids), and phone (`390px`) for cropped faces, wrapping nav buttons, sticky-header overlap, and horizontal overflow.
- **Cross-page & cross-site copy:** Ministry names, schedules, emails, and photos often appear across homepage cards, ministry detail pages, directories, events, `layout.astro`, and sometimes both `churchmain` and `womanexcel`. Search the whole repo before wrapping up.
- **Shared packages:** Reusable UI, Sanity helpers, and client utilities belong in `packages/`, not copy-pasted across both apps.
- **Sanity schemas & queries:** Any schema or GROQ change must stay in sync with generated types (`pnpm typegen:check`) and account for both `development` and `production` datasets.
- **Forms & delivery:** When touching contact/join/newsletter forms, check both the frontend UI and the serverless handler (`apps/womanexcel/api/`). A confirmation toast is not proof an email delivers.
- **Docs:** Most code edits do not need doc edits. Only update `docs/` when a real architectural rule, deployment flow, or secret requirement changes — rewrite or remove stale text rather than appending history.

## Verifying

Use **`pnpm` only** (`pnpm@12.30.1`, Node `26.x`). Never use `npm` or `yarn`.

- **Site changes:** Run `pnpm build:churchmain` and/or `pnpm build:womanexcel` (each runs `astro check`, unit tests, and `astro build`).
- **Route & link integrity:** Run `pnpm verify:routes` after building both apps cleanly without a custom `--base` flag (a leftover `--base` build in `dist/` will cause false failures).
- **Sanity schemas / GROQ:** Run `pnpm typegen:check` and confirm zero diff in generated `sanity.types.ts` files.
- **Sermon pipeline:** Run `pnpm sermons:test` whenever `packages/sermon-pipeline` changes.
- **Real browser pass:** Give any visible UI or photo change a real browser check at desktop and mobile viewports. Walk the actual links, lightboxes, and forms like a visitor — fix rough edges before handing back.
- **Tests:** Keep tests focused on real behavior and regressions (data normalization, URL/email validation, gallery/Sanity invariants). Do not add brittle or redundant test files just to pad test count.

## Where code lives

- `apps/churchmain` — RCCG Cornerstone Assembly Saskatoon (`rccgcornerstonesk.ca`), Astro 7 static site with Sanity sermons/newsletters and BreezeChMS giving/forms.
- `apps/womanexcel` — Cornerstone Excellent Women / Woman Excel (`womanexcel.com`), Astro 7 static site with Vercel serverless forms (`apps/womanexcel/api/`), siloed `/gallery`, and Sanity newsletters.
- `apps/studio` — Shared Sanity Studio (`qd5xjyx2`, `development` and `production` datasets).
- `packages/ui` — Shared UI components.
- `packages/newsletters` — Shared Sanity client, image URL builders, and newsletter helpers.
- `packages/sermon-pipeline` — Automated YouTube sermon ingestion, transcript extraction, and speaker voice attribution.
- `functions/route-site-deploy` — Sanity Blueprint function routing deploy webhooks per site.

### Docs by area

Read the matching doc before changing architecture or infrastructure in that area:

| Area | Read first |
| --- | --- |
| Sanity project, datasets & Studio | [sanity-foundation.md](docs/sanity-foundation.md) |
| Newsletters & deploy hooks | [newsletter-deployments.md](docs/newsletter-deployments.md) |
| Online giving & BreezeChMS | [giving-architecture.md](docs/giving-architecture.md) |
| YouTube sermon ingestion & voices | [sermon-automation.md](docs/sermon-automation.md) |
| 1Password environments & secrets | [secrets-1password.md](docs/secrets-1password.md) |
| Security policy & audit overrides | [SECURITY.md](SECURITY.md) |

## Taste

- **Default to no comment.** Write a comment only for a non-obvious constraint, external quirk, or invariant the code itself cannot show (1–4 lines max). Delete stale or narrating comments whenever you touch a file — outdated comments slow everyone down, and history belongs in `git log`.
- **Simple systems over clever machinery.** Do not preserve complexity just because it already exists, and do not introduce abstractions before two places genuinely need them.
- **Inferred types over `any`.** Keep TypeScript strict and let types carry the contract instead of verbose annotations.
- **No continuously repainting animations** that burn battery or peg GPUs on phones and high-refresh displays.
- **Keep temporary files out of the repo.** Never commit scratch scripts, implementation plans, or PR-only screenshots into the worktree.
- **If a rule here fights the task in front of you, say so loudly** and get sign-off before breaking it.

## Branches, PRs, and issue tracking

- **Branches:** Development merges via PR into `main`. `production` is the shared monorepo production branch, promoted from `main` via a release PR.
- **Pull requests:** Follow [.github/pull_request_template.md](.github/pull_request_template.md) strictly and never open PRs as drafts. Write clean, plain-English descriptions (problem, what changed, how it was verified) that someone with surface-level programming knowledge can understand. Attach UI screenshots via `gh pr create/edit --attach` with `--body-file`, and end with the model used to create the PR.
- **Merging:** Only when the user authorizes merging a PR, validate the change and check CI results, then merge with `gh pr merge --squash --admin` (the preferred merge method for this repository).
- **Reverting:** Use GitHub's native Revert flow on the merged PR to create a dedicated revert PR. Do not substitute a local `git revert` or mix replacement changes into a revert PR. If GitHub's Revert flow is unavailable, explain the blocker before using another approach.
- **Issue tracking:** Track all issues, tasks, and follow-ups exclusively in **Linear** (team `RCC`, accessed via Executor MCP `tools.linear.mcp.*` when not attached directly). Never open GitHub Issues (`gh issue create`); GitHub Issues are disabled on this repository.
