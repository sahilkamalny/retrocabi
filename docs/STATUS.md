# STATUS

Updated: 2026-12-27 (60fps Zero-Blur 3D Perf Overhaul, Brand Headline & Clean Missable Tab)

## Done
- **Home & 3D Perf Overhaul (zero visual loss)**: replaced **5 simultaneous `pointLight`s** with **1 shared gliding `<pointLight>`** in `HeroTrophyCanvas` (~80% less PBR fragment shader math across iridescent clearcoat materials), eliminated **all 23 live CSS `filter: blur(...)` + `mask-image` passes** across `HeroTrophyShowcase` and `LazyTrophyStage` (replaced with pure multi-stop GPU-native `radial-gradient` ellipses + `will-change: opacity` + `duration-150`), isolated WebGL hover updates via `hoveredIndexRef` + `React.memo(HeroTrophyCanvas)` (0 React re-renders inside 3D on hover), disabled unused WebGL stencil buffers (`stencil: false`), and sharpened spring physics (`stiffness: 320, damping: 21`, light ramp `delta * 16`).
- **Brand Headline & Clean `Missable` Tab**: styled home headline as **`Retro`** (`#5499F0` Sapphire blue) + **`Achievements`** (`#F5A623` Hardcore orange) + **`, displayed.`** (`#F2F3F5`). Removed `(x)` count from Game Detail **`Missable`** tab (`All (N) · Earned · Locked · Missable · Story`).
- **Existing Foundation**: memoized leak-free `isWebGLHardwareAvailable()`, shared `TROPHY_SPOTLIGHT` palette across hero & live `3D` mode, uniform proportional stars (`1.04`, `86×86` apex-centered inline icons, `retrocabi-static-v7`), `Earned first` sort, CI pattern secret scan (`--allow-missing-key`), real 3D counter icons, zero-glow inset `ChevronDown` `<select>` controls, synced shelf tile bounce, `hc% | total%` dual rings, `Bronze`/`Silver`/`Gold` without `"tier"`, `Page X of Y · N games`, gray `● Played` dot, List View virtualizer fix, DB schema v4, guest+owner `Appearance`, hardened `ci.yml`, and root `/opengraph-image`.
- **Verified**: `render:trophies`, `typecheck`, `lint`, Vitest (`20/20`), `next build` (`10/10` static incl. `/opengraph-image`), Playwright E2E (`32/32` PASS), `npm audit` (0 moderate+), `scan-secrets.mjs`, and refreshed screenshots.

## In progress
- Pushed to `origin/main` (GitHub Actions CI running).

## Next step
- Flip `sahilkamalny/retrocabi` visibility to public on GitHub when ready; deploy with Postgres (`DATABASE_URL`), Redis REST (`REDIS_URL`), `SESSION_SECRET`, and `RA_API_KEY`.

## Known bugs
- None.

## Open questions
- None — future backlog options documented in `docs/RESEARCH.md`.
