# STATUS

Updated: 2026-12-27 (Floating Gold/Silver 3D Stars, Console-Grouped Pagination, Dual Rings, CI & Root OG)

## Done
- **Floating Base-Less 3D Stars & 5-Chalice Hero**: replaced single pedestal star with identical base-less 10-facet floating 3D **Silver Star (`beaten-casual`)** and **Gold Star (`beaten-hardcore`)** (`height: 1.38`, hovering at `y = 0.22`). Removed stars from landing hero (5 chalices only).
- **Exact Counter Order & Highlights Removed**: reordered profile summary, OG cards, SVG badges, and Compare to **`Casual` (silver star) · `Hardcore` (gold star) · `Platinum` · `Sapphire`**. Removed `Highlight` / `pinnedAchievements` completely from UI, API, and DB. **DB schema v4** tracks `beaten_hardcore` & `beaten_casual` in `progress_snapshots`; only owner account prefs (`theme`, `chimeEnabled`, `showMasteryNumbers`, `chasingGameIds`, `pinnedGameIds`) persist to DB — filter/sort/group stay client-only.
- **Shelf UX, Smart Group Pagination & Enrich Fix**: `Sort` defaults to **`RA display order`** (reordered: `RA display order · Recent · Title · Console`; `Rarest` removed), `Group` defaults to **`Console`**, whole groups pack intact onto pages without splitting headers, `Console` dropdown omits `(N)` counts, draft filters apply only on **`Done`**, `<select>` blurs cleanly after selection, search placeholder reads **`Search`**, List View keeps cover art left & trophy right beside status label, `Appearance` works immediately for guests & owners, and fixed the `enrich?lite=1` abort storm (`trophiesRef` + split `doneArtRef`/`doneTierRef`/`inFlightEnrichRef`) so Bronze/Silver/Gold trophies populate reliably.
- **Game Detail, Pin Controls & Mixed Progress Rings**: default sort `'default'` (`Default order · Locked first · Rarest first · Highest points`), crisp **`Hardcore`** orange / **`Casual`** white pills on earned rows, `Pin`/`Pinned` restored in Game Detail header, shelf tile hover (owner), mobile `FocusSheet`, and `Pinned` showcase bar. Fixed Game Detail `2D ↔ 3D` vertical jump via `md:items-start` + `min-h-[44px]` caption. Mixed `Progress` rings display **`casual% | hc%`** in white `|` `#F5A623` orange (`62px`).
- **CI/CD & OpenGraph**: hardened `.github/workflows/ci.yml` (least-privilege, concurrency, secret scan, high-severity audit, Playwright multi-browser E2E + report artifact); added root `src/app/opengraph-image.tsx` (`1200×630`) + Twitter card metadata across `/`, `/u/[handle]`, `/u/[handle]/game/[gameId]`, and `/u/[handle]/stats`.
- **Verified**: `render:trophies`, `typecheck`, `lint`, Vitest (`20/20`), `next build` (`10/10` static incl. `/opengraph-image`), Playwright E2E (`32/32` PASS), `scan-secrets.mjs`, and refreshed screenshots.

## In progress
- Pushed to `origin/main` (GitHub Actions CI running).

## Next step
- Flip `sahilkamalny/retrocabi` visibility to public on GitHub when ready; deploy with Postgres (`DATABASE_URL`), Redis REST (`REDIS_URL`), `SESSION_SECRET`, and `RA_API_KEY`.

## Known bugs
- None.

## Open questions
- None — future backlog options documented in `docs/RESEARCH.md`.
