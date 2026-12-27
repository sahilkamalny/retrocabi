# STATUS

Updated: 2026-12-27 (Royal Rotating Hero Spotlights, Optical Star Centering, Synced Bounce & Honest HC|Total Ring)

## Done
- **Royal Interactive Landing Showcase (`HeroTrophyShowcase` + `HeroTrophyCanvas`)**: replaced static landing images with instant-paint 2D WebPs that progressively crossfade into **one shared live WebGL `<Canvas>`** holding all 5 procedural 3D trophies (`bronze`, `silver`, `gold`, `platinum`, `sapphire`) slowly rotating clockwise (`0.42` rad/s, `0.85` on hover; paused for `prefers-reduced-motion` / `Save-Data` / software WebGL). Hovering any column illuminates an overhead volumetric spotlight cone, shelf light pool, label glow, and real Three.js colored `pointLight` in that trophy's exact model color (`#BE8357`, `#C8CFD9`, `#DCB65D`, `#DCE8F7`, `#2B7AE2`) with a synchronized spring upward bounce. Zero `three` JS loaded on `/u/[handle]` shelves.
- **Optical Star Apex Centering (`retrocabi-static-v6`)**: shifted trimmed star icons (`beaten-casual`, `beaten-hardcore`) up in `scripts/render-trophies.ts` (`108×108`, `top: 3 / bottom: 17`) so the 10-facet geometric apex center sits dead-on the `50%` midline instead of ~5.3% below it.
- **Synchronized Shelf Tile Bounce & Honest `hc% | total%` Ring**: synced `GameCoverTile` and shelf trophy hover lift to the exact same `transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:-translate-y-1.5` (contact shadow stays anchored). Fixed `DualProgressRing` to display **`hc% | total%`** (using `Math.floor`, `<1%`, and exact-fraction tooltip) instead of `hc% | casualOnly%` — eliminates confusing `2% | 0%` readouts where total casual progress is always `>=` hardcore.
- **Existing Foundation**: CI pattern secret scan (`--allow-missing-key`), real 3D counter icons (`Casual · Hardcore · Platinum · Sapphire`), zero-glow inset `ChevronDown` `<select>` controls, `Bronze`/`Silver`/`Gold` without `"tier"`, `Page X of Y · N games` pagination, gray `● Played` dot, List View virtualizer fix, `showMasteryNumbers` removed, DB schema v4, guest+owner `Appearance`, hardened `ci.yml`, and root `/opengraph-image`.
- **Verified**: `render:trophies`, `typecheck`, `lint`, Vitest (`20/20`), `next build` (`10/10` static incl. `/opengraph-image`), Playwright E2E (`32/32` PASS), `npm audit` (0 moderate+), `scan-secrets.mjs`, and refreshed screenshots.

## In progress
- Pushed to `origin/main` (GitHub Actions CI running).

## Next step
- Flip `sahilkamalny/retrocabi` visibility to public on GitHub when ready; deploy with Postgres (`DATABASE_URL`), Redis REST (`REDIS_URL`), `SESSION_SECRET`, and `RA_API_KEY`.

## Known bugs
- None.

## Open questions
- None — future backlog options documented in `docs/RESEARCH.md`.
