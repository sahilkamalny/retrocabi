# STATUS

Updated: 2026-12-26 (PlayStation Blue, 3D Lighting Parity, Logout & UX Fixes — Pushed)

## Done
- Live RA API verified (`docs/API.md`, `docs/RESEARCH.md`), safety hooks, `.agents/skills/verify/`.
- Full P0 + P1 app: Next.js 16.5.3 + React 19.3.1 + Tailwind 4.3.5 + TS 5.9.3, DB/store adapters, RA client, optional motto sign-in, 4 `next/og` routes, legal/ops pages, CI.
- **PlayStation royal-blue `Completed`**: `#0B5EC9` primary / `#2A7CE6` accent in 3D (`geometry.ts`), `#3B8DF2` UI/OG token (~5.5:1 on `#111214`), regenerated PNG/WebP renders (`B=S=G=1.75`, `C=P=2.28`, `minY=0`).
- **Matched all 5 landing lineup labels** (`Bronze`, `Silver`, `Gold`, `Completed`, `Platinum`) to their trophy colors.
- **3D lighting parity fixed**: replaced sparse 4-panel `<Lightformer>` env in `TrophyCanvas.tsx` with `PMREMGenerator` + `RoomEnvironment` + `ACESFilmicToneMapping` (`exposure: 1.08`) + identical lights/positions as `render-trophies.ts`; fixed fallback box height containment.
- **Header & UX fixes**: `Wordmark` always shows `retrocabi.net` and navigates to `/` (never logs out); added explicit `Sign in` / `Account` + `Sign out` header controls; default achievement sort set to `'default'` (`Default order`); removed leftover underline on trophy-count filters (dim inactive instead).
- **Verified**: `render:trophies` PASS, `typecheck` PASS, `lint` 0 errors/0 warnings, Vitest `17/17` PASS, `next build` 0 warnings, Playwright `28/28` PASS (4 browsers, 0 long tasks), `scan-secrets.mjs` PASS, scratch dirs cleaned.

## In progress
- User review before starting P2.

## Next step
- Proceed to P2 (compare two players, embeddable badge, themes, offline SW) only after user approval.

## Known bugs
- None. (`MegaLibrary1000` shows `0.0407` CLS locally; unauthenticated `/api/me` intentionally returns HTTP 401.)

## Open questions
- Optional live checks: Lighthouse mobile CLI, real-device QA, live motto sign-in, and prod env config.
