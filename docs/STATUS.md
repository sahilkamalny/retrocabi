# STATUS

Updated: 2026-12-26 (Sapphire Blue Completed Trophy Complete — Pushed)

## Done
- Live RA API verified (`docs/API.md`, `docs/RESEARCH.md`), safety hooks, `.agents/skills/verify/`.
- Full P0 + P1 app: Next.js 16.5.3 + React 19.3.1 + Tailwind 4.3.5 + TS 5.9.3, DB/store adapters, RA client, optional motto sign-in, 4 `next/og` routes, legal/ops pages, CI.
- **Unified 3D trophies (models → photos → live 3D)**: smooth 96-seg circular plinth (`y = 0.000`), exact `B=S=G=1.750` & `C=P=2.280`, shared fixed camera, `Box3` Vitest invariant, conflict-free 360° `OrbitControls`.
- **Sapphire-blue `Completed` trophy & UI token**: anodized cobalt-sapphire (`#4D86D1` primary / `#7AAEE8` accent in 3D, `#6CA4EE` text/glyph token at ~7.2:1 contrast) applied across `geometry.ts`, regenerated PNG/WebP renders, `globals.css`, `TrophyBadgeIcon`, landing lineup label, shelf counters, and Shelf OG card.
- **Physical wall-mounted shelves (`<ShelfLedge />`)**, live RA `imageIcon`/`ImageBoxArt` fix (`toRaMediaUrl()` + `?lite=1` visible-row loader), earned-only achievement trophy art in Game Detail, decluttered stats, ascending OG cards, docs/README synced.
- **Verified**: `render:trophies` PASS (`B=S=G=1.75, C=P=2.28, minY=0`), `typecheck` PASS, `lint` 0 errors/0 warnings, Vitest `17/17` PASS, `next build` 0 warnings, Playwright `28/28` PASS (4 browsers), `scan-secrets.mjs` PASS, scratch dirs cleaned.

## In progress
- User review before starting P2.

## Next step
- Proceed to P2 (compare two players, embeddable badge, themes, offline SW) only after user approval.

## Known bugs
- None. (`shelf1280` had 1 `51ms` long task and `MegaLibrary1000` `0.0407` CLS locally; unauthenticated `/api/me` intentionally returns HTTP 401.)

## Open questions
- Optional live checks: Lighthouse mobile CLI, real-device QA, live motto sign-in, and prod env config.
