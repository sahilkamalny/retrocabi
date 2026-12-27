# STATUS

Updated: 2026-12-27 (WebGL Leak Fix, Proportional Stars, 3D Spotlights, Two-Tone Hero & Earned First)

## Done
- **WebGL Context-Leak Root-Cause Fix (`spotlights.ts`)**: `useSyncExternalStore(() => canRunHeroWebGL())` previously probed `canvas.getContext('webgl2')` on **every hover re-render**, exhausting browser WebGL limits (~8–16 contexts) and triggering `webglcontextlost` (freezing hero trophies back to 2D). Added a module-memoized, immediately-released `isWebGLHardwareAvailable()` helper shared across both `HeroTrophyShowcase` and `TrophyCanvas` (zero leaks after unlimited hovers).
- **3D Model Mode Parity + Two-Tone Hero + Cursor Polish**: extracted shared `TROPHY_SPOTLIGHT` palette (all 7 models incl. Silver/Gold Stars) into `src/lib/trophy3d/spotlights.ts`. Added the exact same clockwise rotation (`0.42` rad/s, `0.85` hover; pauses cleanly on OrbitControls drag / reduced motion), spring hover lift, real Three.js colored `pointLight`, and feathered volumetric spotlight cone/pool to `TrophyCanvas` + `LazyTrophyStage` (using `frameloop="demand"` with conditional `invalidate()`). Styled `"displayed."` as a calm Platinum→Sapphire two-tone gradient on `/` and switched landing hover zones to `cursor-default` (non-clickable).
- **Proportional Star Scaling (`retrocabi-static-v7`) & `Earned first`**: uniformly scaled 3D floating stars (`height: 1.04, width: 1.09, floatOffsetY: 0.36`, fixing non-uniform Y-only scaling) and scaled inline star icons to `86×86` (`top: 17 / bottom: 25` inside `128×128`) so ink weight matches chalices and the 10-facet apex sits dead-on the `50%` midline. Added **`Earned first`** (`earned-first`) to Game Detail achievement `Sort` (`Default order · Earned first · Locked first · Rarest first · Highest points`).
- **Existing Foundation**: royal rotating landing showcase, CI pattern secret scan (`--allow-missing-key`), 3D counter icons, zero-glow inset `ChevronDown` `<select>` controls, synced shelf tile bounce, `hc% | total%` dual rings, `Bronze`/`Silver`/`Gold` without `"tier"`, `Page X of Y · N games`, gray `● Played` dot, List View virtualizer fix, `showMasteryNumbers` removed, DB schema v4, guest+owner `Appearance`, hardened `ci.yml`, and root `/opengraph-image`.
- **Verified**: `render:trophies`, `typecheck`, `lint`, Vitest (`20/20`), `next build` (`10/10` static incl. `/opengraph-image`), Playwright E2E (`32/32` PASS), `npm audit` (0 moderate+), `scan-secrets.mjs`, and refreshed screenshots.

## In progress
- Pushed to `origin/main` (GitHub Actions CI running).

## Next step
- Flip `sahilkamalny/retrocabi` visibility to public on GitHub when ready; deploy with Postgres (`DATABASE_URL`), Redis REST (`REDIS_URL`), `SESSION_SECRET`, and `RA_API_KEY`.

## Known bugs
- None.

## Open questions
- None — future backlog options documented in `docs/RESEARCH.md`.
