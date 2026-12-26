# STATUS

Updated: 2026-12-26 (Live imageIcon Fix, Earned-Only Trophy Art & Docs Synced)

## Done
- Live RA API verified (`docs/API.md`, `docs/RESEARCH.md`), safety hooks, `.agents/skills/verify/`.
- Full P0 + P1 app: Next.js 16.5.3 + React 19.3.1 + Tailwind 4.3.5 + TS 5.9.3, DB/store adapters, RA client, optional motto sign-in, 4 `next/og` routes, legal/ops pages, CI.
- **Unified 3D trophies (models → photos → live 3D)**: smooth 96-seg circular plinth (`y = 0.000`), exact `B=S=G=1.750` & `C=P=2.280`, shared fixed camera, `Box3` Vitest invariant, conflict-free 360° `OrbitControls`.
- **Physical wall-mounted shelves (`<ShelfLedge />`)**: angled top deck, beveled fascia, cast wall shadow, grounded contact shadows across landing, spotlight, continuous shelf rows, and OG cards.
- **Game cover art & live image fix**: normalized raw `/Images/*.png` via `toRaMediaUrl()` inside `buildShelfFromAwardsAndProgress()` (fixed real live HTTP 404s!), added visible-row `?lite=1` 7-day cached `ImageBoxArt` loader, `failedSrc` recovery in `GameCoverTile`, and removed deprecated `interest-cohort=()` header.
- **Earned-only achievement trophy art**: replaced Game Detail checkmarks with Bronze/Silver/Gold 3D trophy art (demo/fallback) and `15px` accent trophies (live RA) **only** when earned; locked rows show zero trophy art.
- **Docs & cleanup**: synced `README.md`, `docs/PLAN.md`, `docs/DECISIONS.md`, `docs/STATUS.md`; removed temporary scratch dirs.
- **Verified**: `typecheck` PASS, `lint` 0 errors/0 warnings, Vitest `17/17` PASS, `next build` 0 warnings, Playwright `28/28` PASS (4 browsers, 0 long tasks), live RA Chromium image check PASS, `scan-secrets.mjs` PASS.

## In progress
- User review before starting P2.

## Next step
- Proceed to P2 (compare two players, embeddable badge, themes, offline SW) only after user approval.

## Known bugs
- None. (`MegaLibrary1000` shows `0.0407` CLS locally; unauthenticated `/api/me` intentionally returns HTTP 401.)

## Open questions
- Optional live checks: Lighthouse mobile CLI, real-device QA, live motto sign-in, and prod env config.
