# STATUS

Updated: 2026-12-27 (3D Gold Star, Lustrous Sapphire, Full-Width Shelves, 5 Tabs & RA Dual Rings)

## Done
- Live RA API verified (`docs/API.md`, `docs/RESEARCH.md`), safety hooks, `.agents/skills/verify/`, MIT `LICENSE`.
- **6 Unified Procedural 3D Trophies (`minY = 0`)**: `Bronze`/`Silver`/`Gold` (`1.750`), sculpted 10-facet brushed-gold 5-point Star **`Beaten`** (`1.750`, replaces flat disc SVG across shelves, spotlight modal, OG exports, milestones, friends), opalescent crystal **`Platinum`** (`2.280`), and jewel-grade royal-cobalt **`Sapphire`** (`2.280`, matched luster & cyan→cobalt iridescence).
- **Zero-Shift Instant 3D Transition**: removed `group-hover:-translate-y-1` on clickable `LazyTrophyStage`, preloaded `TrophyCanvas` chunk on pointer hover/focus, explicitly anchored `OrbitControls` `target={[0,0,0]}`, and kept static `<img>` visible underneath until WebGL renders frame 1 (`onFirstFrame` crossfade + persistent CSS contact shadow at 0 GPU cost).
- **Full-Width Shelves & UX**: removed permanent left spotlight column (4-col desktop / 3-col tablet / 2-col mobile); added opaque floating desktop Hover Tooltip + quick top-right **`3D`** inspect modal; kept mobile bottom `FocusSheet`; removed **`Save as mine`** completely; moved **`Shelf material`** (+ mastery `#`, chime) into dedicated **`Appearance`** visual preferences popover (`PATCH /api/me/preferences` persisted in DB).
- **5-Tab Architecture & Dual Progress Rings**: `All` (all visible played games, `Rarest` default, `24`/page), `Mastered` (`Sapphire` + `Platinum` + `Beaten` gold star), `Incomplete` (unmastered games displaying highest earned `Bronze`/`Silver`/`Gold` tier trophy via demo or cached `?lite=1&handle=`), owner-only **`Chasing`** (deduplicated & owned-library validated), and **`Progress`** (all played games highest → lowest % with RA-style white casual + `#F5A623` hardcore dual circular rings). Fixed `LiveAnnouncerProvider` setState-during-render crash on pin/chase; locked Pin/Edit/Highlight/Chase strictly to signed-in owner.
- **Verified**: `typecheck`, `lint`, Vitest (`20/20`), `next build`, Playwright E2E (`32/32`), `scan-secrets.mjs`, and refreshed screenshots (`docs/screenshots/{hero,shelf,game,share-suite}.png`).

## In progress
- Ready to push to `origin/main`.

## Next step
- Flip `sahilkamalny/retrocabi` visibility to public on GitHub when ready; deploy with Postgres (`DATABASE_URL`), Redis REST (`REDIS_URL`), `SESSION_SECRET`, and `RA_API_KEY`.

## Known bugs
- None. (Unauthenticated `/api/me*` intentionally returns HTTP 401 with `Cache-Control: private, no-store`.)

## Open questions
- None — future backlog options documented in `docs/RESEARCH.md`.
