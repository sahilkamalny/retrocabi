# AGENTS.md — retrocabi.net

`retrocabi.net` turns any RetroAchievements (RA) profile into a console-grade 3D trophy cabinet. Read `docs/STATUS.md` before working and rewrite it before stopping. Full spec lives in `BRIEF.md` (read only the sections needed).

## Commands
- `npm run dev` — local dev server (`http://localhost:3000`)
- `npm run typecheck && npm run lint && npm test` — TS strict, ESLint, Vitest
- `npm run build` — production build
- `npm run test:e2e` — Playwright suite (multi-viewport + touch)
- `npm run render:trophies` — regenerate static WebP/PNG trophy assets from 3D models
- `node .agents/skills/verify/scripts/scan-secrets.mjs` — key-leak check (prints pass/fail only)

## Folder map
- `src/app/` — App Router pages, layouts, route handlers (`/api/**`), OG routes
- `src/components/` — UI (`shelf/`, `trophy3d/`, `game/`, `profile/`, `stats/`, `auth/`, `ui/`)
- `src/lib/config.ts` — single source for app name (`retrocabi.net`), short name (`retrocabi`), domain
- `src/lib/ra/` — central RA API client, Zod schemas, rate limiter, cache/singleflight, normalizers
- `src/lib/domain/` — pure domain logic (awards, dedup, tiers, rarity, RetroRatio, milestones, dates)
- `src/lib/db/` — durable DB adapter (SQLite dev / Postgres prod), migrations, auth/session/opt-out
- `src/lib/store/` — shared cache, rate-limit, and distributed singleflight lock adapter
- `src/lib/demo/` — clearly labeled demo fixtures (never written to prod DB)
- `public/trophies/` — pre-rendered WebP/PNG trophies (no game art committed)
- `docs/` — `STATUS.md`, `DECISIONS.md`, `API.md`, `RESEARCH.md`, `PLAN.md`

## Rules that must never break
1. **Casual, not Softcore**: translate API `softcore` values to `Casual` in one place; UI always says Casual / Hardcore.
2. **One trophy per game**: highest visible award only (`mastered` Platinum, `completed` frosted Platinum, `beaten-hardcore` Gold, `beaten-softcore` Silver). Never rely on color alone.
3. **Hidden & event awards**: build trophies/counts only from `VisibleUserAwards`; never infer hidden titles or bring them back from progress. Exclude `Events` (`ConsoleID: 101`, `IsGameSystem: false`) and site awards from game counts.
4. **Hardcore purity**: casual unlocks never count toward hardcore stats; keep set-updated trophies with a note; deterministic `DisplayOrder` tie-break (`AwardedAt` desc, `Title` asc).
5. **RA key & secrets**: server-only (`RA_API_KEY`); strip `y=` from every log/error/trace; NEVER open, print, or copy `.env.local`. Never commit `.env*` (except `.env.example`) or RA game art.
6. **Untrusted text & SSRF**: render RA text as plain text (no auto-linked mottos); image/OG routes allow only `https://media.retroachievements.org` under `/Images/` and `/UserPic/` with no redirects or SVG pass-through.
7. **Security & privacy**: enforce auth/validation/rate-limits inside route handlers & server code (not only `proxy.ts`); `Cache-Control: private, no-store` + `Vary: Cookie` on auth/me routes; `noindex` on `/u/` and preview hosts WITHOUT `Disallow: /u/` in `robots.txt`; check ULID opt-out blocklist everywhere.
8. **Perf & 3D**: load `three`/R3F only for live featured/inspected trophy (`frameloop="demand"`, DPR <= 2, no drei CDN presets, code-split out of initial shelf); pixel art unoptimized with whole-multiple `pixelated` scaling; `<time>` SSR-safe local formatting; `prefers-reduced-motion` overrides for `<ViewTransition>`.
9. **No external CDNs at runtime**: only `media.retroachievements.org` game/badge/avatar artwork. Fonts, scripts, sounds, icons, and 3D assets are self-hosted.
10. **Verify honestly**: run `.agents/skills/verify/SKILL.md` checks before finishing any milestone. Never fabricate verification results.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
