# STATUS

Updated: 2026-12-27 (Elevated Floating Stars `0.50` & `?v=9` Trophy Cache-Busting)

## Done
- **Exact 1:1 2D/3D Star Parity (`?v=9` + `retrocabi-static-v9` SW)**: appended `?v=9` to every `/trophies/` URL across all components and `public/sw.js` `PRECACHE_URLS`, immediately evicting stale 1-year `immutable`-cached `height: 1.38` star renders so 2D matches live 3D (`height: 1.04`) with zero manual cache clearing. Verified `topDiffPx: 0`, `heightDiffPx: 2` (`1` CSS px at `2x` DPR) on `Metal Sector 2099`.
- **Elevated Floating Stars (`floatOffsetY: 0.36 → 0.50`)**: raised `TROPHY_SPECS.star.floatOffsetY` in `src/lib/trophy3d/geometry.ts` (`y ∈ [0.50, 1.54]`, bbox center `1.02`, apex hub `~0.965`, balanced between `0.875` standard and `1.14` grand chalices), regenerated `public/trophies/beaten-{casual,hardcore}.{png,webp}` & icons, aligned `TrophyCanvas.tsx`/`geometry.ts` comments, and updated `README.md` and `docs/PLAN.md`.
- **Refreshed Shelf Screenshot**: updated `docs/screenshots/shelf.png` showing the elevated Silver Star aligned optically beside box art and top-right counters.
- **Previous Foundation**: RA site-award schema fix (`API_GetUserAwards.php`), pre-baked spotlight WebPs (`0` live CSS blur/mask/clip-path), RA badge-wall upgrade fix (`Sarconius`: `1,385 Sapphire · 31 Hardcore`), paginated `Progress` (`24`/page), `Done (num)` filter count, CI pattern secret scan, DB v4, and root `/opengraph-image`.
- **Verified**: `render:trophies`, `typecheck`, `lint`, Vitest (`22/22`), `next build` (`10/10` static), Playwright E2E (`32/32` PASS), `scan-secrets.mjs` (`PASS`), and `2x` DPR visual + pixel-bounds parity check (`0` console errors, `0` 404s, `0` unversioned `/trophies/` URLs).

## In progress
- Pushing latest fix to `origin/main`.

## Next step
- Flip `sahilkamalny/retrocabi` visibility to public on GitHub when ready; deploy with Postgres (`DATABASE_URL`), Redis REST (`REDIS_URL`), `SESSION_SECRET`, and `RA_API_KEY`.

## Known bugs
- None.

## Open questions
- None — future backlog options documented in `docs/RESEARCH.md`.
