# Design & Engineering Plan — retrocabi.net

## 1. Visual Direction & Tokens
**Concept**: *A calm, modern physical trophy gallery.* Neutral charcoal graphite canvas, generous whitespace, wall-mounted anodized display shelves, single-axis hairline dividers, solid elevated panels (no nested boxes, no stacked `backdrop-filter`), and restrained metal tones. Copy stays short, direct, and human.

| Token | Value | Use |
|---|---|---|
| `--color-canvas` | `#111214` | Primary page canvas |
| `--color-surface` | `#17191D` | Solid quiet elevated surface (modals, inputs, toast) |
| `--color-surface-hover` | `#1E2127` | Subtle hover elevation |
| `--color-hairline` | `rgba(255, 255, 255, 0.08)` | Single-axis rules and quiet edges |
| `--color-hairline-strong` | `rgba(255, 255, 255, 0.16)` | Active/focused edges |
| `--color-text-primary` | `#F2F3F5` | Primary text (~16.5:1 contrast on `#111214`) |
| `--color-text-secondary` | `#A4AAB4` | Secondary metadata (~7.7:1 contrast) |
| `--color-text-muted` | `#838A96` | Subtle labels (~5.2:1 contrast — clears WCAG AA 4.5:1) |
| `--color-platinum` | `#E8F1FF` | `100% Casual` mastery (opalescent crystal-ice chrome) |
| `--color-sapphire` | `#5499F0` | `100% Hardcore` mastery (balanced royal-cobalt text/glyph, ~6.3:1 on `#111214`) |
| `--color-gold` | `#DCB65D` | Beaten games (5-pt brushed-gold star medallion) & Gold tier (25+ pts) |
| `--color-silver` | `#BAC3CF` | Silver achievement tier (6–24 pts, Game Detail only) |
| `--color-bronze` | `#BE8357` | Bronze achievement tier (0–5 pts, Game Detail only) |
| `--color-focus` | `#9FB6DA` | Subtle cool focus ring / fallback wash |

**Typography** (build-time self-hosted via `next/font/google`; `Oxanium` dropped):
- Display & UI: **Instrument Sans** (400, 500, 600, 700) with `tabular-nums`
- Monospace (verification codes, `#N`, ULIDs): **JetBrains Mono** (400, 500)

## 2. Unified Procedural 3D Trophy Family (`src/lib/trophy3d/geometry.ts`)
Models are **code-authored 3D geometry first**, then photographed offscreen into static 2D assets (`scripts/render-trophies.ts`)—never the reverse. All five share a smooth 96-segment circular plinth in matte anodized charcoal (`#1B1D22`) flush at `y = 0.000`, enforced by `normalizeHeightAndFloor()` and Vitest `Box3` assertions (`src/lib/trophy3d/geometry.test.ts`):

| Tier | Spec | Exact Height | Plinth Radius | Plinth Height | Silhouette & Finish |
|---|---|---:|---:|---:|---|
| `bronze` | `standard` | `1.750` | `0.56` | `0.26` | Fluted goblet cup, brushed bronze (`#BE8357`) — achievements 0–5 pts |
| `silver` | `standard` | `1.750` | `0.56` | `0.26` | Fluted goblet cup, satin silver (`#BAC3CF`) — achievements 6–24 pts |
| `gold` | `standard` | `1.750` | `0.56` | `0.26` | Twin-handled chalice cup, warm gold (`#DCB65D`) — achievements 25+ pts |
| `beaten-casual` | `star` | `1.040` | *none* | *none* | Base-less floating 10-facet satin-silver 5-point Star (`#BFC9D6`/`#E3EAF2`, uniform scale `w: 1.09`, `y = 0.50`) — beaten Casual |
| `beaten-hardcore` | `star` | `1.040` | *none* | *none* | Identical base-less floating 10-facet brushed-gold 5-point Star (`#DEB85F`/`#F2DA96`, uniform scale `w: 1.09`, `y = 0.50`) — beaten Hardcore |
| `platinum` | `grand` | `2.280` | `0.66` | `0.31` | Spire chalice + orbital collar, opalescent crystal-ice (`#DCE8F7`/`#EFF6FF`, `iridescence: 1.0`, `clearcoat: 1.0`) — 100% Casual mastery |
| `sapphire` | `grand` | `2.280` | `0.66` | `0.31` | Identical grand silhouette, jewel-grade royal-cobalt (`#2B7AE2`/`#5AA4F8`, `iridescence: 0.65–0.72`, `clearcoat: 1.0`) — 100% Hardcore mastery |

Static renders share **one fixed camera** (`fov: 30, pos: [0, 1.48, 5.15], lookAt: [0, 1.08, 0]`) and warm-neutral softbox lighting. Rendering at equal box dimensions preserves the real `1.75 : 2.28` scale hierarchy across UI and OG cards. Live `3D` mode (`TrophyCanvas` + `LazyTrophyStage`, using memoized leak-free `isWebGLHardwareAvailable()`) mounts the identical meshes with conflict-free 360° `OrbitControls`, continuous clockwise turntable spin (paused while dragging or under reduced motion), spring hover lift (`stiffness: 320, damping: 21`), `stencil: false`, and feathered descending volumetric spotlight cones (`will-change-[opacity]` cached blur wrappers) + Three.js `pointLight`s (`TROPHY_SPOTLIGHT` shared with the landing showcase, which collapses 5 lights into 1 gliding `pointLight` and drives hover via `hoveredIndexRef` + `React.memo`). Accolade hierarchy strictly follows **`Bronze < Silver < Gold < Silver Star < Gold Star < Platinum < Sapphire`**.

## 3. Physical Shelving, Cover Art & Information Hierarchy
- **Wall-mounted `<ShelfLedge />`**: angled perspective top deck, beveled anodized front fascia, cast wall shadow with bracket shadows, and grounded contact shadow ellipses under every plinth. Spans continuously across every shelf row on `/u/[handle]`, plus landing, spotlight, game detail, and OG cards.
- **Game cover art (`<GameCoverTile />`)**: native-ratio RA `ImageBoxArt` (loaded via rate-limit-safe `?lite=1` 7-day cached `API_GetGame.php` for visible shelf rows, max 2 concurrent) → crisp pixel-art `ImageIcon` fallback → original restrained geometric sleeves in Demo Mode. Uses `failedSrc` state (never locks out newly arrived URLs). Visible on desktop/mobile shelves, spotlight, focus sheet, and Game Detail hero.
- **Earned-only achievement trophy art**: in `GameDetailClient`, earned achievements replace the checkmark with matching Bronze/Silver/Gold 3D trophy art (in demo/fallback) or display a crisp `15px` tier trophy beside RA's real pixel badge (live). Locked achievements show **zero trophy art** (lock icon or locked grayscale badge only).
- **Full-width shelves, 5 tabs & smart grouping**: Removed permanent left spotlight (`4`-col desktop, `3`-col tablet, `2`-col mobile) in favor of an opaque desktop Hover Tooltip + quick top-right `Pin` (owner) & `3D` inspect modal and mobile `FocusSheet`. Profile counters ordered **`Casual · Hardcore · Platinum · Sapphire`** using our optically centered 3D icon models (`public/trophies/icons/`, stars apex-aligned to the `50%` midline). Default sort **`RA display order`** (no `Rarest`), default group **`Console`** with whole-group intact pagination (footer reads `Page X of Y · N games`), draft filters apply only on **`Done`**, `<select>` controls use `appearance-none` inset `ChevronDown` with zero focus glow, List View keeps cover art left & trophy right (`Bronze`/`Silver`/`Gold` without `"tier"`, muted gray dot beside `Played`), and mixed `Progress` rings display **`hc% | total%`** (`Math.floor` + `<1%`, orange HC left `|` white Total/Casual right). Shelf grid cover art and trophy bounce in exact sync; inline badges stay static. Landing hero upgrades after instant 2D paint to a single shared WebGL turntable (`HeroTrophyCanvas`) rotating all 5 chalices clockwise with exact-color overhead volumetric spotlights and real Three.js colored `pointLight`s on hover. `Highlight` and `showMasteryNumbers` removed completely; filter state is never persisted to DB (v4 stores only `theme`, `chimeEnabled`, `pinnedGameIds`, `chasingGameIds`, `beaten_hardcore`/`beaten_casual` snapshots, and watchlist).
- **Ascending OG cards**: `pickShelfDisplayKinds()` picks up to 2 distinct **earned** mastery categories ordered strictly left-to-right (`platinum → sapphire`) across both the Shelf card (`1200×630`) and Story card (`1080×1920`), handling 0/1/2 honestly with zero fake trophies. Beaten counts display an inline SVG gold star (no external glyph fetch).
- **No stacked `backdrop-filter`**: `.panel` is solid `#17191D`; `.overlay-glass` blur is reserved strictly for sticky header and bottom navigation.

## 4. Performance & Data Flow Architecture
- **Window virtualization**: `useWindowVirtualizer` + `O(1)` `indexByGameId` map + `ResizeObserver` `scrollMargin` + `min-h-[260px]` stability.
- **On-demand ref-driven 3D**: `three` / R3F loads via `next/dynamic` (`ssr: false`) only after clicking `3D` (`frameloop="demand"`, DPR ≤ 2, zero React `setState` during pointer/orientation updates).
- **Large achievement lists**: `.ach-row` uses `content-visibility: auto; contain-intrinsic-size: 0 92px;`.
- **Bundle & caching**: `optimizePackageImports` for `lucide-react`, `@base-ui/react`, `motion`; immutable 1-year `Cache-Control` on `/trophies/:path*` and `/icons/:path*`.
- **RA API adapter (`src/lib/ra/`)**: SWR cache (`v1:` prefix), negative cache (120s unknown user), distributed singleflight lock, `MAX_IN_FLIGHT = 3`, parallel `API_GetUserCompletionProgress` pagination, `Retry-After` backoff, `y=` redaction, Zod schemas.
- **Storage & DB**: `src/lib/store/` (Memory locally / Redis REST prod) and `src/lib/db/` (`node:sqlite` locally / Postgres `pg` prod).

## 5. Milestones & Gate
1. **M1–M6 (Done)**: Repo memory, live RA verification, full P0 + P1 app, motto sign-in, 4 `next/og` routes, legal/ops pages, CI.
2. **Pre-P2 Revisions (Done)**: Unified round 3D plinths (`1.75`/`2.28`), calm graphite gallery, physical `<ShelfLedge />`, conflict-free 360° orbit, ascending OG cards, cover art everywhere, earned-only achievement trophy art, decluttered stats, docs/README sync, `17/17` Vitest & `28/28` 4-browser E2E pass, pushed to private GitHub repo `sahilkamalny/retrocabi`.
3. **P2 + Logged-In Features + v3 Taxonomy (Done)**: MIT `LICENSE`, DB v3 (`progress_snapshots` migrated to `sapphire`/`platinum`/`beaten`, `friends_watchlist`, `defaultSort: 'rarest'`), showcase achievement captions & favorite ordering, `/compare`, `/friends`, XML-escaped pure-SVG `/api/badge/[handle]` (`card` + `compact`), live `?mode=boxart` mosaic preview, 4 shelf material themes (`vault`/`obsidian`/`brass`/`frost`), `Easy to finish` filter, `All` + `Mastered` tabs, `View on RA` profile link, `Sapphire` / crystal `Platinum` / Gold Star `Beaten` taxonomy, and zero-API-caching `public/sw.js` (`retrocabi-static-v2`).
