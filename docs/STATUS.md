# STATUS

Updated: 2026-12-26 (Sapphire / Crystal Platinum / Gold Star Taxonomy, All + Mastered Tabs & UX Polish)

## Done
- Live RA API verified (`docs/API.md`, `docs/RESEARCH.md`), safety hooks, `.agents/skills/verify/`, MIT `LICENSE` (repo audit clean for public release).
- **Final Trophy Taxonomy (`no Ruby`)**: `Bronze` (`0–5 pts`), `Silver` (`6–24 pts`), `Gold` (`25+ pts`) mark individual in-game achievements only (earned-only on Game Detail). `Beaten` uses a brushed-gold 5-point Star medallion (`#DCB65D`). `Platinum` (`100% Casual`) uses upgraded opalescent crystal-ice (`2.280`, `metalness: 0.92`, `iridescence: 1.0`, `clearcoat: 1.0`). `Sapphire` (`100% Hardcore`) uses balanced royal cobalt (`#2C72CD`/`#5295E7` 3D, `#5499F0` UI/OG, `2.280`). Profile summary shows `Sapphire · Platinum · Beaten`; `completed.{png,webp}` removed; zero `ruby` references.
- **Shelf & Game UX**: `All` tab lists all visible played games (incl. 0-trophy started games; never resurrects hidden awards), default sort `Rarest`, paginated `24`/page; new `Mastered` tab (`Sapphire` + `Platinum`); `View on RA` profile link (non-demo); `Hardcore` / `Casual` wording standardized; `Win condition` emerald outline pill (`#7FD1A6`); grounded CSS contact shadow persists in live 3D mode (0 GPU cost); live inline Mosaic preview on `/stats`.
- **OG, Badges & DB v3**: inline `<svg>` gold stars in all 4 `next/og` routes & pure-SVG `/api/badge/[handle]` (eliminating Satori glyph fetches); DB migration v3 (SQLite + Postgres) updates `progress_snapshots` (`sapphire`, `beaten`) and `defaultSort: 'rarest'`; `public/sw.js` bumped to `retrocabi-static-v2`.
- **Auth Security Verified**: live RA API probe proved Web API v1 ignores `z` (key-to-user binding absent, HTTP `200`/`200` `sameKeys: true`, `403` on `dorequest`), so Web API key login is unsafe and motto verification remains (10-min expiry, stale `retrocabi-XXXX-XXXX` hidden, cache invalidated on verify, redirects straight to `/u/<username>`).
- **Verified**: `typecheck`, `lint`, Vitest (`20/20`), `next build`, Playwright E2E (`32/32`), `scan-secrets.mjs`, and refreshed screenshots (`docs/screenshots/{hero,shelf,game,share-suite}.png`).

## In progress
- Ready to push to `origin/main` and share final review with the user.

## Next step
- Flip `sahilkamalny/retrocabi` visibility to public on GitHub when ready; deploy with Postgres (`DATABASE_URL`), Redis REST (`REDIS_URL`), `SESSION_SECRET`, and `RA_API_KEY`.

## Known bugs
- None. (Unauthenticated `/api/me*` intentionally returns HTTP 401 with `Cache-Control: private, no-store`.)

## Open questions
- None — future backlog options documented in `docs/RESEARCH.md` (Want-to-Play curation, OBS stream overlay widget, RA v2 OAuth 2.0 when available).
