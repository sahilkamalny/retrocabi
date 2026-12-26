# STATUS

Updated: 2026-12-26 (Physical Shelf, Ascending OG & 3D Orbit Complete — Pushed to GitHub)

## Done
- Live RA API verified (`docs/API.md`, `docs/RESEARCH.md`), safety hooks, `.agents/skills/verify/`.
- Full P0 + P1 app: Next.js 16.5.3 + React 19.3.1 + Tailwind 4.3.5 + TS 5.9.3, DB/store adapters, RA client, optional motto sign-in, 4 `next/og` routes, legal/ops pages, CI.
- **Unified 3D trophies & conflict-free 360° orbit**: smooth 96-seg circular plinth (`y = 0.000`), exact `B=S=G=1.750` & `C=P=2.280`, shared fixed camera, `Box3` Vitest invariant. `OrbitControls` pauses hover-tilt while dragging, double-click resets, honest WebGL fallback notice.
- **Physical wall-mounted display shelves (`<ShelfLedge />`)**: angled top deck, beveled anodized front fascia, cast wall shadow, and grounded plinth contact shadows across landing, spotlight, continuous shelf rows, and OG cards.
- **Ascending Shelf & Story OG cards**: `pickShelfDisplayKinds()` selects up to 3 distinct **earned** tiers ordered left-to-right (`silver → gold → completed → platinum`), handling 0/1/2/3 gracefully with zero fake trophies. Bronze omitted from game shelves (individual 0–5 pt achievements only).
- **Cleanup & verification**: removed temporary `playwright-shots/`, `test-results/`, `playwright-report/`; refreshed artifact carousel only. `typecheck` PASS, `lint` 0 errors/0 warnings, Vitest `17/17` PASS, `next build` 0 warnings, Playwright `28/28` PASS (4 browsers), `scan-secrets.mjs` PASS, `npm audit` 0 vulnerabilities.

## In progress
- User review before starting P2.

## Next step
- Proceed to P2 (compare two players, embeddable badge, themes, offline SW) only after user approval.

## Known bugs
- None. (`MegaLibrary1000` shows `0.0407` CLS locally; under 0.10 threshold.)

## Open questions
- Optional live checks: run Lighthouse mobile when CLI is installed, real-device QA, one live motto sign-in, and configure prod env before deploying.
