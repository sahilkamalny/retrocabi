# STATUS

Updated: 2026-12-27 (RA Badge-Wall Mastery Fix, Progress Pagination, Done Count, Feathered Spotlights & Headline)

## Done
- **Critical RA Badge-Wall Consistency Fix (`rules.ts`)**: live probe on `Sarconius` (#1 leaderboard, 1,440 games) revealed players can hide duplicate `Mastery/Completion` badges on RA's showcase wall (`VisibleUserAwards`) while keeping `Game Beaten` visible (`Alone in the Dark`, `19226`: `MasteryAwardsCount: 1414`, only `99` visible masteries vs `1,415` visible beaten badges!). `buildShelfFromAwardsAndProgress` now upgrades **already-visible** games when public `API_GetUserCompletionProgress.HighestAwardKind` is strictly higher — making Shelf, Counters, Stats, and Game Detail 100% consistent — while truly hidden games (absent from `VisibleUserAwards`) remain strictly excluded.
- **Paginated `Progress` Tab & `Done (num)`**: removed the hardcoded `.slice(0, 120)` cutoff in `Progress` and added full `24`-per-page pagination (`Prev / Page X of Y · N games / Next`) with per-page `activeEnrichIds` enrichment. Restored live draft result count **`Done (num)`** in `Sort & Filter` via shared `matchesShelfFilters()`.
- **Spotlight Revert & Headline Update**: reverted hero and live `3D` spotlight visuals back to the feathered descending volumetric cone (`clipPath` inside blurred `will-change-[opacity]` wrapper + `filter: blur(4px)` deck pool) while keeping all WebGL perf wins (1 gliding `pointLight`, `React.memo`, `hoveredIndexRef`, `stencil: false`, `stiffness: 320, damping: 21`). Updated home headline to **`Retro`** (`#5499F0` blue) + **`Achievements,`** (`#F2F3F5` white) + **`displayed.`** (`#F5A623` orange).
- **Existing Foundation**: memoized leak-free `isWebGLHardwareAvailable()`, shared `TROPHY_SPOTLIGHT` palette, uniform proportional stars (`1.04`, `86×86` apex-centered icons, `retrocabi-static-v7`), `Earned first` sort, clean `Missable` tab, mobile `360px`/`390px` polish, CI pattern secret scan (`--allow-missing-key`), zero-glow inset `ChevronDown` selects, synced shelf tile bounce, `hc% | total%` dual rings, `Bronze`/`Silver`/`Gold` without `"tier"`, gray `● Played` dot, List View virtualizer fix, DB schema v4, guest+owner `Appearance`, hardened `ci.yml`, and root `/opengraph-image`.
- **Verified**: `render:trophies`, `typecheck`, `lint`, Vitest (`20/20`), `next build` (`10/10` static incl. `/opengraph-image`), Playwright E2E (`32/32` PASS), `npm audit` (0 moderate+), `scan-secrets.mjs`, and refreshed screenshots.

## In progress
- Pushed to `origin/main` (GitHub Actions CI running).

## Next step
- Flip `sahilkamalny/retrocabi` visibility to public on GitHub when ready; deploy with Postgres (`DATABASE_URL`), Redis REST (`REDIS_URL`), `SESSION_SECRET`, and `RA_API_KEY`.

## Known bugs
- None.

## Open questions
- None — future backlog options documented in `docs/RESEARCH.md`.
