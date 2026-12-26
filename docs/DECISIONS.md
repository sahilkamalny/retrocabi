# DECISIONS

- 2026-12-26: Use `npm` + committed `package-lock.json` — `pnpm` is not installed in the workspace environment.
- 2026-12-26: Pin `typescript@5.9.3` (not 7.x) — `eslint-config-next@16.5.3` requires `typescript >=4.8.4 <6.1.0`.
- 2026-12-26: Use `@base-ui/react@1.10.0` for accessible headless primitives — officially renamed from `@base-ui-components/react` in v1.0.
- 2026-12-26: Use Node built-in `node:sqlite` for zero-config local dev durable DB behind `src/lib/db/` adapter (with `pg` Postgres adapter for `DATABASE_URL` prod) — zero native C++ compilation issues on Node 25.
- 2026-12-26: Load RA images directly from `media.retroachievements.org` (`unoptimized`, `referrerPolicy="no-referrer"`) — live probe confirmed HTTP 200, `ACAO: *`, and 1-year cache headers with/without Referer. Use strictly allowlisted server fetch only for `next/og` and accent-color extraction.
- 2026-12-26: Treat `API_GetAchievementDistribution` `h=0` as casual-only (verified live on game 17530: `h=1` top=69, `h=0` top=10, sum ≈ distinct players). Label hardcore mastery and casual completion denominators separately and honestly.
- 2026-12-26: Pair `Oxanium` (display/lowercase wordmark) + `Instrument Sans` (UI, `tabular-nums`) + `JetBrains Mono` (codes/formulas) via build-time `next/font/google` self-hosting.
- 2026-12-26: Add `.agents/hooks.json` `PreToolUse` guard blocking accidental `read_file`/shell dumps of `.env.local` — defense in depth alongside `AGENTS.md`.
- 2026-12-26: Store all RA API calls behind one adapter seam (`src/lib/ra/`) — enables future swap to RA v2 / OAuth 2.0 and clean unit/e2e fakes.
- 2026-12-26: Replace ink-navy `#0A0F1F` + stacked `.vault-glass` blur with calm neutral graphite `#111214` / `#17191D` and single-axis hairlines — removes visual clutter, nested boxes, and GPU blur compositing overhead.
- 2026-12-26: Drop `Oxanium`; use `Instrument Sans` (display + UI, `tabular-nums`) + `JetBrains Mono` (codes/formulas) — cleaner editorial hierarchy and fewer font downloads.
- 2026-12-26: Unify all 5 procedural 3D trophies on a smooth 96-segment circular anodized plinth (`y = 0.000`) with exact height tiers (`bronze = silver = gold = 1.750`, `completed = platinum = 2.280`, identical grand silhouette) rendered with one fixed camera and enforced via Vitest `Box3` invariants — eliminates mismatched shapes/heights and keeps relative scale honest across UI and OG exports.
- 2026-12-26: Switch `ShelfClient` to `useWindowVirtualizer` + `O(1)` `indexByGameId` map + `ResizeObserver` `scrollMargin`, move `TrophyCanvas` tilt to ref-driven damped `useFrame` (`invalidate()` only while settling), add `content-visibility: auto` on `.ach-row`, enable `optimizePackageImports`, set immutable 1-year headers on `/trophies/*` & `/icons/*`, and parallelize `API_GetUserCompletionProgress` pagination under `MAX_IN_FLIGHT = 3`.
- 2026-12-26: Move the `3D` button into the caption line below the shelf ledge and use equal box dimensions in OG share cards — eliminates plinth overlap and prevents artificial height distortion.
- 2026-12-26: Replace the 1px shelf rule with a reusable physical wall-mounted `<ShelfLedge />` (lit angled perspective top deck, thick beveled anodized front fascia, cast wall shadow, grounded plinth contact shadows), spanning continuously across each shelf row — makes it read unmistakably as a real display shelf.
- 2026-12-26: Pause hover-tilt in `TrophyCanvas` while dragging `OrbitControls` (`onStart`/`onEnd`), expand polar angles, add double-click reset, and show an explicit fallback label when WebGL is unavailable — smooth conflict-free 360° 3D rotation.
- 2026-12-26: Order Shelf OG Card display trophies via `pickShelfDisplayKinds()` — up to 3 distinct **earned** categories ordered strictly ascending left-to-right (`silver -> gold -> completed -> platinum`), centering 1/2/3 trophies or rendering an empty shelf for 0 earned. Omit Bronze from game shelves/OG (RA defines only 4 game-level award tiers; Bronze represents 0–5 pt individual achievements inside game pages).
- 2026-12-26: Show game cover art across desktop + mobile shelf rows, spotlight, focus sheet, and Game Detail hero: real RA `ImageBoxArt` via rate-limit-safe `?lite=1` (7-day cached `API_GetGame.php` for first 6 visible live games), crisp pixel-art `ImageIcon` fallback for remaining games, and restrained original procedural sleeves in Demo Mode (never committing RA copyrighted art).
- 2026-12-26: Declutter shelf/spotlight/game headers: keep Rank, pts, Join date + 4 trophy counts on `/u/[handle]`, remove duplicate `Mastered` / `All unlocks` labels when equal to Hardcore, and move secondary metrics (`RetroPts`, `Casual pts`, `Completion %`, `Shelf level`) to the `Stats` room.
- 2026-12-26: Normalize `imageIcon` through `toRaMediaUrl()` inside `buildShelfFromAwardsAndProgress()` — fixed a live HTTP 404 where raw `/Images/*.png` paths resolved against localhost instead of `https://media.retroachievements.org`. Replace Game Detail checkmarks with earned-only tier trophy art (`bronze`/`silver`/`gold` in demo/fallback, `15px` badge accent on live RA); keep locked rows trophy-free.
- 2026-12-26: Recolor `Completed` from frosted grey (`#A0AEBF`) to anodized cobalt-sapphire blue (`#4D86D1` primary / `#7AAEE8` accent in 3D, `#6CA4EE` text/glyph token at ~7.2:1 contrast on `#111214`) while keeping the exact `2.280` grand silhouette and circular plinth — pops cleanly against mirror Platinum and satin Silver.





