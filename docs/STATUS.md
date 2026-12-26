# STATUS

Updated: 2026-12-26 (Midpoint Cobalt Blue, 3-Trophy Story Card, README Screenshots & Research Complete)

## Done
- Live RA API verified (`docs/API.md`, `docs/RESEARCH.md` including competitive audit vs. Cheevodex, Wasabi, stphn/retro, MasteryHub, and overlays).
- Full P0 + P1 app: Next.js 16.5.3 + React 19.3.1 + Tailwind 4.3.5 + TS 5.9.3, DB/store adapters, RA client, optional motto sign-in, 4 `next/og` routes, legal/ops pages, CI.
- **Unified 3D trophies & 1:1 `RoomEnvironment` live parity**: smooth 96-seg circular plinth (`y = 0.000`), exact `B=S=G=1.750` & `C=P=2.280`, balanced royal-cobalt `Completed` (`#2C72CD` / `#5295E7` in 3D, `#5499F0` UI/OG ~6.3:1 on `#111214`), matched landing lineup colors, conflict-free 360° `OrbitControls`.
- **3-trophy ascending Shelf & Story OG cards**: `pickShelfDisplayKinds()` across both `1200×630` Shelf and `1080×1920` Story cards (`0/1/2/3` distinct earned tiers ascending left-to-right on physical floating shelves).
- **Polished `README.md` + `docs/screenshots/`**: 4 copyright-free Demo Mode previews; removed dropped `Oxanium` from `THIRD_PARTY_NOTICES.md`; public-safety audit confirmed zero secrets, zero RA game art, zero personal emails/paths.
- **Naming standard decided & kept**: `retrocabi.net` everywhere user-facing; `retrocabi` slug for `package.json`, repo, folder, and storage keys.
- **Verified**: `render:trophies` PASS, `typecheck` PASS, `lint` 0 errors/0 warnings, Vitest `17/17` PASS, `next build` 0 warnings, Playwright `28/28` PASS (4 browsers), `scan-secrets.mjs` PASS, scratch dirs cleaned.

## In progress
- User review (and license choice before flipping repo public) before starting P2.

## Next step
- Proceed to P2 (compare two players, box-art mosaic toggle, easy-to-master discovery, embeddable badge, themes, offline SW) only after user approval.

## Known bugs
- None. (`MegaLibrary1000` shows `0.0407` CLS locally; unauthenticated `/api/me` intentionally returns HTTP 401.)

## Open questions
- Choose open-source license (e.g. `MIT`) before making `sahilkamalny/retrocabi` public.
