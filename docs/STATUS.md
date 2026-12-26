# STATUS

Updated: 2026-12-26 (Cover Art, Decluttered Stats & Shelf Polish — Pushed)

## Done
- Live RA API verified (`docs/API.md`, `docs/RESEARCH.md`), safety hooks, `.agents/skills/verify/`.
- Full P0 + P1 app: Next.js 16.5.3 + React 19.3.1 + Tailwind 4.3.5 + TS 5.9.3, DB/store adapters, RA client, optional motto sign-in, 4 `next/og` routes, legal/ops pages, CI.
- **Unified 3D trophies & conflict-free 360° orbit**: smooth 96-seg circular plinth (`y = 0.000`), exact `B=S=G=1.750` & `C=P=2.280`, shared fixed camera, `Box3` Vitest invariant.
- **Physical wall-mounted shelves (`<ShelfLedge />`)**: angled top deck, beveled fascia, cast wall shadow, grounded contact shadows across landing, spotlight, continuous shelf rows, and OG cards.
- **Game cover art everywhere**: real RA `ImageBoxArt` via `?lite=1` (7d cache, first 6 visible live games), crisp `ImageIcon` fallback, original procedural sleeves in Demo Mode; visible on desktop/mobile shelves, spotlight, focus sheet, and Game Detail hero.
- **Decluttered stats**: shelf header trimmed to Rank, pts, member date + 4 trophy counts; duplicate `Mastered`/`All` labels removed; `RetroPts`, `Casual pts`, `Completion %`, and `Shelf level` moved to `Stats`.
- **Ascending Shelf & Story OG cards**: `pickShelfDisplayKinds()` (`silver → gold → completed → platinum`, 0/1/2/3 earned).
- **Verified**: `typecheck` PASS, `lint` 0 errors/0 warnings, Vitest `17/17` PASS, `next build` 0 warnings, Playwright `28/28` PASS (4 browsers), `scan-secrets.mjs` PASS, scratch dirs cleaned.

## In progress
- User review before starting P2.

## Next step
- Proceed to P2 (compare two players, embeddable badge, themes, offline SW) only after user approval.

## Known bugs
- None. (`shelf1280` had 1 `62ms` long task and `MegaLibrary1000` `0.0407` CLS locally.)

## Open questions
- Optional live checks: Lighthouse mobile CLI, real-device QA, live motto sign-in, and prod env config.
