# STATUS

Updated: 2026-12-26 (Pre-P2 Revision Complete — Ready for Review)

## Done
- Repo memory, git, `.gitignore`, `.agents/skills/verify/`, `.agents/hooks.json`, live RA API probe (`docs/API.md`, `docs/RESEARCH.md`).
- Next.js 16.5.3 + React 19.3.1 + Tailwind 4.3.5 + TS 5.9.3 + `node:sqlite`/Postgres DB + Memory/Redis REST store + RA client (parallel pagination under `MAX_IN_FLIGHT = 3`, singleflight, `y=` redaction).
- P0 + P1 complete: landing, shelf (grid/list), spotlight, mobile focus sheet, game page, stats/Trophy Log, motto sign-in, 4 `next/og` PNG routes, legal/ops pages, CI.
- **Unified 3D trophies**: smooth 96-seg circular plinth (`y = 0.000`), exact `bronze = silver = gold = 1.750` and `completed = platinum = 2.280` (same grand silhouette), single fixed camera, `Box3` Vitest invariant.
- **Gallery redesign & concise copy**: neutral graphite `#111214` / `#17191D`, `Instrument Sans` + `JetBrains Mono` (dropped `Oxanium`), single-axis hairlines, non-overlapping cover+trophy grid, unobstructed `3D` toggle below ledge, terse human copy.
- **Perf optimizations**: `useWindowVirtualizer`, `O(1)` lookup map, ref-driven R3F tilt (`frameloop="demand"`), `content-visibility: auto` on `.ach-row`, solid `.panel` (no stacked blur), `optimizePackageImports`, immutable 1y asset cache headers. CSS bundle `68K → 50K`.
- **Verified**: `typecheck` PASS, `lint` 0 errors/0 warnings, Vitest `16/16` PASS, `next build` 0 warnings, Playwright `28/28` PASS (4 browsers), `scan-secrets.mjs` PASS, `npm audit` 0 vulnerabilities, 2 visual review rounds inspected.

## In progress
- User sign-off on revised build before starting P2.

## Next step
- Proceed to P2 (compare two players, embeddable badge, themes, offline SW) only after user approval.

## Known bugs
- None. (`MegaLibrary1000` shows `0.0407` CLS locally; well under 0.10 threshold.)

## Open questions
- Optional live checks: run Lighthouse mobile when CLI is installed, real-device QA, and one live motto sign-in.
- Configure prod env (`DATABASE_URL`, `REDIS_URL`, `REDIS_TOKEN`, `SESSION_SECRET`, `SITE_URL`, `CONTACT_EMAIL`, `TRUSTED_PROXY`) before deploying; check in with `#coders` on RA Discord.
