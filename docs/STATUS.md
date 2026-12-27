# STATUS

Updated: 2026-12-27 (3D Star Elevation, Centered Inline Icons, Hover Bounce, List Spacing & Clean Prefs)

## Done
- **3D Floating Star Fix & Centered Inline Icons**: wrapped `<primitive object={group} />` inside `<group ref={modelRef} position={[0, -1.08, 0]}>` in `TrophyCanvas.tsx` so `beaten-casual`/`beaten-hardcore` keep their `+0.22` `floatOffsetY` in live `3D` view (zero floor clipping; matches 2D 1:1). Added tightly trimmed `128×128` optically centered icons (`public/trophies/icons/*.{png,webp}`) for inline text contexts (Pinned bar, List View, `Progress`, `Chasing`, Game Detail, Compare, Friends, Milestones, Mosaic OG) while keeping shelf/3D-stage baselines flush at `y = 0`. Bumped `public/sw.js` to `retrocabi-static-v5`.
- **Tactile Hover, `Played` Dot & List Spacing**: restored springy hover bounce (`cubic-bezier(0.34,1.56,0.64,1)`) on shelf tiles, landing hero chalices, pinned bar, list/progress/chasing rows, and `LazyTrophyStage`. Restored the muted gray circle dot left of **`Played`** in List View when no trophy is earned. Added `getItemKey` + `virtualizer.measure()` on view/rows changes to eliminate stale Grid→List row-height gaps.
- **Removed `showMasteryNumbers` & Enriched Progress/Chasing**: removed `"Show mastery numbers (#)"` cleanly from `Appearance`, client storage, API route, DB defaults/sanitizer, `FocusSheet`, and shelf UI (`Appearance` now persists only `theme` + `chimeEnabled`, alongside owner `chasingGameIds`/`pinnedGameIds`). Extended `activeEnrichIds` to `Progress` (first 24) and `Chasing` so Bronze/Silver/Gold tier icons populate across all tabs.
- **Existing Foundation**: base-less floating Silver/Gold Stars, 5-chalice hero, `Casual · Hardcore · Platinum · Sapphire` counter order, DB schema v4, `RA display order` + `Console`-grouped whole-group pagination, draft filters (`Done`), mixed `casual% | hc%` dual rings, guest+owner `Appearance`, Game Detail `2D ↔ 3D` parity, hardened `.github/workflows/ci.yml`, and root `/opengraph-image`.
- **Verified**: `render:trophies`, `typecheck`, `lint`, Vitest (`20/20`), `next build` (`10/10` static incl. `/opengraph-image`), Playwright E2E (`32/32` PASS), `npm audit` (0 moderate+), `scan-secrets.mjs`, and refreshed screenshots.

## In progress
- Pushed to `origin/main` (GitHub Actions CI running).

## Next step
- Flip `sahilkamalny/retrocabi` visibility to public on GitHub when ready; deploy with Postgres (`DATABASE_URL`), Redis REST (`REDIS_URL`), `SESSION_SECRET`, and `RA_API_KEY`.

## Known bugs
- None.

## Open questions
- None — future backlog options documented in `docs/RESEARCH.md`.
