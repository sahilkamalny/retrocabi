# STATUS

Updated: 2026-12-27 (CI Secret Scan, 3D Counter Icons, Zero-Glow Selects, Bounce Scope & Ring Order)

## Done
- **CI Fix (`scan-secrets.mjs --allow-missing-key`)**: added pattern-based secret scanning (`.env*` commits, private keys, `gh*_`, `AKIA*`, `y=` 24+ char query literals) and `--allow-missing-key` flag so GitHub Actions CI passes cleanly without `RA_API_KEY` injected while keeping local strict exact-key scans (`exit 2` if unset without the flag).
- **Top-Right 3D Counter Icons, Zero-Glow Selects & Clean Copy**: replaced flat star glyphs and bare numbers in profile counters with our actual centered 3D icon renders (`beaten-casual`, `beaten-hardcore`, `platinum`, `sapphire`). Replaced native OS `<select>` arrows with `appearance-none` + inset `ChevronDown` and removed focus glow/outline completely on all `<select>` elements (`globals.css` + Tailwind). Removed `"tier"` from `"Bronze"`/`"Silver"`/`"Gold"` labels and replaced `"· grouped intact"` with `"· N games"` in pagination.
- **Hover Bounce Scope & Dual Ring Order**: kept hover bounce strictly on surfaces with a `3D` toggle (Shelf grid tiles and `LazyTrophyStage`); removed bounce from Landing hero chalices, Pinned bar, List View, `Progress`, and `Chasing`. Reordered mixed `DualProgressRing` text to **`hc% | casual%`** (orange Hardcore left `|` white Casual right) matching the `● Hardcore · ● Casual` legend.
- **Existing Foundation**: 3D floating star elevation fix, centered `public/trophies/icons/` (`retrocabi-static-v5`), gray `● Played` dot, fixed Grid→List virtualizer spacing, `showMasteryNumbers` removed, `activeEnrichIds` on `Progress`/`Chasing`, DB schema v4, `RA display order` + `Console`-grouped pagination, guest+owner `Appearance`, hardened `ci.yml`, and root `/opengraph-image`.
- **Verified**: `render:trophies`, `typecheck`, `lint`, Vitest (`20/20`), `next build` (`10/10` static incl. `/opengraph-image`), Playwright E2E (`32/32` PASS), `npm audit` (0 moderate+), `scan-secrets.mjs`, and refreshed screenshots.

## In progress
- Pushed to `origin/main` (GitHub Actions CI running).

## Next step
- Flip `sahilkamalny/retrocabi` visibility to public on GitHub when ready; deploy with Postgres (`DATABASE_URL`), Redis REST (`REDIS_URL`), `SESSION_SECRET`, and `RA_API_KEY`.

## Known bugs
- None.

## Open questions
- None — future backlog options documented in `docs/RESEARCH.md`.
