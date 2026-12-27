# STATUS

Updated: 2026-12-27 (RA Site-Award Schema Fix, Pre-Baked Spotlights & Trophy Cache Header)

## Done
- **Fixed `ra_schema_mismatch` on `API_GetUserAwards.php` (`schemas.ts` + `rules.ts`)**: live probes on `MaxMilyin` and `RAEvents` caught RA returning `Title: null`, `ConsoleID: null`, `ConsoleName: null` (and nullable `AwardData`/`AwardDataExtra`/`DisplayOrder`) on site/event awards (`Certified Legend`, `Achievement Unlocks Yield`, etc.). Made `VisibleAwardSchema` nullable with safe defaults, guarded `AwardData > 0 && ConsoleID > 0` in `isGameAward()`, and added a Vitest regression test.
- **Pixel-Identical Pre-Baked Spotlight Textures (`retrocabi-static-v8`)**: added `renderSpotlightTextures()` in `scripts/render-trophies.ts` baking the exact 3 feathered CSS spotlight layers + deck pool into 14 tiny transparent WebPs (`public/trophies/spotlights/*.webp`). `HeroTrophyShowcase` and `LazyTrophyStage` now fade plain `<img>` textures (`0` live CSS `filter: blur`, `0` `mask-image`, `0` `clip-path`) — **pixel-for-pixel identical** at locked 60–120fps.
- **Trophy Asset Revalidation Fix (`next.config.ts`)**: relaxed `/trophies/:path*` from `max-age=31536000, immutable` to `public, max-age=3600, stale-while-revalidate=86400` and bumped SW to `retrocabi-static-v8` so browsers pick up refreshed 3D renders automatically.
- **Existing Foundation**: non-stacking RA-matched trophy buckets (`Sarconius`: `1,385 Sapphire · 31 Hardcore`), RA badge-wall upgrade fix, paginated `Progress` (`24`/page), `Done (num)` filter count, `Retro` blue / `Achievements,` white / `displayed.` orange headline, 1 gliding `pointLight` + `memo` + `hoveredIndexRef`, memoized WebGL probe, uniform proportional stars (`1.04`, `86×86` icons), `Earned first` sort, clean `Missable` tab, CI pattern secret scan (`--allow-missing-key`), zero-glow inset `ChevronDown` selects, DB v4, and root `/opengraph-image`.
- **Verified**: `render:trophies`, `typecheck`, `lint`, Vitest (`20/20`), `next build` (`10/10` static incl. `/opengraph-image`), Playwright E2E (`32/32` PASS), `npm audit` (0 moderate+), `scan-secrets.mjs`, and refreshed screenshots.

## In progress
- Pushed to `origin/main` (GitHub Actions CI running).

## Next step
- Flip `sahilkamalny/retrocabi` visibility to public on GitHub when ready; deploy with Postgres (`DATABASE_URL`), Redis REST (`REDIS_URL`), `SESSION_SECRET`, and `RA_API_KEY`.

## Known bugs
- None.

## Open questions
- None — future backlog options documented in `docs/RESEARCH.md`.
