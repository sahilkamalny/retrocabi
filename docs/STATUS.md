# STATUS

Updated: 2026-12-26 (Auth UX, Motto Cache, Dev Indicator & 3D Scale Parity Fixed)

## Done
- Live RA API verified (`docs/API.md`, `docs/RESEARCH.md`), safety hooks, `.agents/skills/verify/`, MIT `LICENSE` added (repo audit clean for public release).
- Full P0 + P1 app: Next.js 16.5.3 + React 19.3.1 + Tailwind 4.3.5 + TS 5.9.3, DB/store adapters, RA client, optional motto sign-in, 4 `next/og` routes, legal/ops pages, CI.
- **Unified 3D trophies & 1:1 `RoomEnvironment` live parity**: smooth 96-seg circular plinth (`y = 0.000`), exact `B=S=G=1.750` & `C=P=2.280`, balanced royal-cobalt `Completed` (`#2C72CD`/`#5295E7` in 3D, `#5499F0` UI/OG), conflict-free 360° `OrbitControls`, ascending 3-trophy Shelf & Story OG cards.
- **Logged-in owner features (DB schema v2 SQLite + Postgres)**: custom showcase captions & favorite reordering (`ShelfClient` + `GameDetailClient`, fixed missing `x-csrf-token` on preference PATCH), server-verified daily `progress_snapshots` + 30d deltas (`/api/me/snapshots`), `friends_watchlist` up to 10 profiles with feed + opt-out cascade (`/api/me/watchlist`, `/friends`).
- **P2 complete**: `/compare` side-by-side player comparison (with `StarRunner` demo rival), embeddable pure-SVG `/api/badge/[handle]` (`card` `460×120` + `compact` `360×44`, XML-escaped, `frame-ancestors 'none'` intact), box-art vs 3D mosaic toggle (`?mode=boxart`), 4 shelf material themes (`vault`/`obsidian`/`brass`/`frost`), `Easy to finish` unfinished filter, offline service worker (`public/sw.js`, never caches `/api/`).
- **Verified**: `typecheck` PASS, `lint` 0 errors/0 warnings, Vitest `20/20` PASS, `next build` 0 warnings, Playwright `32/32` PASS (4 browsers), `scan-secrets.mjs` PASS, `npm audit` 0 vulnerabilities, visual inspection pass fixed mosaic footer clipping + Demo Mode theme override + `%` decimal alignment.

## In progress
- Ready for user review (and optional GitHub visibility flip to public).

## Next step
- Flip `sahilkamalny/retrocabi` visibility to public on GitHub when ready; deploy with Postgres (`DATABASE_URL`), Redis REST (`REDIS_URL`), `SESSION_SECRET`, and `RA_API_KEY`.

## Known bugs
- None. (Unauthenticated `/api/me*` intentionally returns HTTP 401 with `Cache-Control: private, no-store`.)

## Open questions
- None — ready for deployment or future community integrations (`#coders` Discord check-in before heavy traffic).
