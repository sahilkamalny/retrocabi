# Design & Engineering Plan — retrocabi.net

## 1. Visual Direction & Tokens
**Concept**: *A private trophy vault after dark.* Deep ink-navy gallery walls lit from above, razor-edged dark glass shelf ledges, heavy lathe-turned metal trophies, and a softly blurred wash of the focused game's artwork tinting the ambient room.

| Token | Value | Use |
|---|---|---|
| `--ink-950` | `#060A15` | Deepest vault backdrop / vignette edge |
| `--ink-900` | `#0A0F1F` | Primary page canvas |
| `--ink-800` | `#0E162B` | Elevated band / recessed trough |
| `--glass-surface` | `rgba(22, 32, 58, 0.72)` | Translucent shelf rails, sheets, modals (opaque `#16203A` under `prefers-reduced-transparency`) |
| `--glass-edge` | `rgba(221, 231, 243, 0.14)` | Top/side glass bevel hairline |
| `--text-primary` | `#F0F4FA` | Primary text (16:1+ contrast on `#0A0F1F`) |
| `--text-secondary` | `#B2BFD4` | Secondary metadata (9.5:1+ contrast) |
| `--text-muted` | `#8797B2` | Subtle labels (5.6:1+ contrast — clears WCAG AA 4.5:1!) |
| `--platinum` | `#DDE7F3` | Mastered (mirror chrome) & Completed (matte frosted + label) |
| `--gold` | `#E3B552` | Beaten Hardcore & Gold achievement tier (25+ pts) |
| `--silver` | `#B4BECA` | Beaten Casual & Silver achievement tier (6–24 pts) |
| `--bronze` | `#B9784A` | Bronze achievement tier (0–5 pts) |
| `--focus` | `#4C8DFF` | Default focus ring / accent (overridden subtly by server-extracted game accent) |

**Typography** (build-time self-hosted via `next/font/google`):
- Display & lowercase `retrocabi.net` wordmark: **Oxanium** (500, 600, 700)
- UI & readable body: **Instrument Sans** (400, 500, 600, 700) with `tabular-nums` for all scores, counts, ranks, and timestamps
- Monospace (verification codes, formulas, ULIDs): **JetBrains Mono** (400, 500)

## 2. Original Procedural 3D Trophy Silhouettes (Non-Color Differentiated)
Generated via lathe-turned geometry in `src/lib/trophy3d/geometry.ts`, reused identically by live R3F (`<TrophyStage />`) AND `scripts/render-trophies.ts` (headless PNGs for `next/og` + WebPs for shelf tiles):
1. **Mastered (Platinum)** — Tall faceted spire chalice + floating orbital halo collar + stepped octagonal plinth. Mirror chrome (`metalness: 0.96, roughness: 0.12, clearcoat: 0.85`).
2. **Completed (Frosted Platinum)** — Identical chalice silhouette in matte sandblasted pewter/frosted glass (`metalness: 0.25, roughness: 0.72, clearcoat: 0.08`) + explicit `Completed` chip.
3. **Beaten Hardcore (Gold)** — Broad fluted goblet cup + twin swept side fins + beveled round pedestal (`#E3B552`, `metalness: 0.92, roughness: 0.22`).
4. **Beaten Casual (Silver)** — Compact crowned urn with stepped collar + flared plinth (`#B4BECA`, `metalness: 0.88, roughness: 0.28`).
5. **Unfinished** — Unlit recessed slate plinth silhouette with SVG/CSS progress ring around the perimeter (off the main trophy shelf; shown in *Almost there* / *Unfinished* tab).

Lighting: 100% procedural `RoomEnvironment` / drei `<Lightformer>` panels — zero external HDRI/CDN fetches.

## 3. Screen Wireframes

### Landing (`/`)
```
┌────────────────────────────────────────────────────────────────┐
│ retrocabi.net (wordmark)           [Demo shelf] [Sign in] [?]  │
├────────────────────────────────────────────────────────────────┤
│  Hero (left):                         Visual stage (right):    │
│  Turn RetroAchievements into          Floating spotlighted     │
│  a trophy vault worth showing.        3D Platinum/Gold/Silver  │
│  [ Enter RA username... ][ Open ]     trophies on lit glass    │
│  or Explore demo shelf ->             ledge (static PNG first, │
│                                       live 3D on interaction)  │
│  Recent / "This is me" chip                                    │
│  Plain trust strip: No account needed · Public data only ·     │
│                     No passwords or API keys ever              │
└────────────────────────────────────────────────────────────────┘
```

### Profile Shelf (`/u/[handle]` — Desktop >= 1024px)
```
┌────────────────────────────────────────────────────────────────┐
│ retrocabi.net   [Search...]      [Share] [Stats] [Sign in/Me]  │
├────────────────────────────────────────────────────────────────┤
│ Avatar · Handle [Title]  · #Rank · HC/Casual pts · RetroPts    │
│ Motto (plain text) · Member since · Completion % · Level Ring  │
│ Counts: [★ Plat] [◇ Completed] [● Gold] [● Silver] · [This is me]│
├───────────────────────────────┬────────────────────────────────┤
│  FEATURED STAGE (sticky left) │  SHELF TOOLBAR (sticky top)    │
│  Dynamic blurred game art wash│  [Shelf] [Chasing] [Almost]    │
│  Live 3D trophy (drag/tilt)   │  [Grid | List] [Sort] [Filter] │
│  Companion engraved plaque    │  [Group: None|Console|Year]    │
│  Box art · Console · Date     │  ───────────────────────────── │
│  HC/Casual progress · Rarity  │  == LIT GLASS SHELF LEDGE ==   │
│  Median time · [Open game ->] │  [Trophy + Box Art] [Trophy..] │
│                               │  == LIT GLASS SHELF LEDGE ==   │
│                               │  (virtualized 1,000+ rows)     │
└───────────────────────────────┴────────────────────────────────┘
```

### Profile Shelf (`/u/[handle]` — Phone < 768px)
- Compact sticky header (`retrocabi` + search icon + menu/share)
- Scrollable profile summary card (avatar, handle, level ring, key counts)
- Vertical glass shelf (2-column compact pedestals OR 1-column scannable vertical list)
- One tap on any tile opens **Focus Preview Bottom Sheet** (own history entry, swipe/esc close, focus restore, live 3D or crisp PNG toggle, `[Open full game]` CTA)
- Sticky thumb-reach bottom control bar (Search, Filter/Sort sheet, Stats, Share) with `env(safe-area-inset-bottom)`

### Game Page (`/u/[handle]/game/[gameId]`)
- Blurred hero artwork backdrop + back button (restores shelf scroll & focus!) + direct RA game/forum links
- Side-by-side box art (native ratio, never cropped), title screen, ingame screenshot (pixelated whole-multiple scaling), earned trophy plaque + optional live 3D inspect modal, playtime (`UserTotalPlaytime`), median time (if available), HC/Casual mastery rarity with exact denominator tooltip, Set Updated notice if applicable
- Persisted sort (`Unearned first`, `Points`, `Rarest`, `Default`) & filter (`All`, `Earned`, `Locked`, `Missable`, `Progression`)
- Scannable vertical achievement ledger: crisp 64px pixel-art badge (`unoptimized`), tier medal + label, title, description, points + RetroPoints + RetroRatio, type chip (`Missable`/`Progression`/`Win`), unlock rarity bar + exact %, local timestamp, direct link to RA achievement page

### Stats Room & Trophy Log (`/u/[handle]/stats`)
- Lazy-loads `API_GetAchievementsEarnedBetween` (with covered period banner + cached historical slices)
- Summary tiles, Milestones strip (`#1`, `#10`, `#25`, `#50`, `#100`…), Trophies by Console bars, Trophies by Year chart, Hardcore share meter, Hardest-won unlocks, Activity calendar with streaks, Chronological Trophy Log grouped by day, Year-in-Review share card CTA, Mastery Mosaic builder modal

## 4. Critique & Anti-Slop Redo
- **What felt generic in first draft?** Uniform rounded bordered cards wrapping every shelf game.
- **Redo**: Remove card boxes around shelf items; stand each trophy + box art **directly above a continuous horizontal dark-glass shelf ledge** with a crisp specular top edge and soft shadow pool beneath each trophy. Only the active focused item illuminates a soft colored halo behind it and lifts slightly (`translateY(-6px)`).
- **What felt noisy on mobile?** Putting 6 filter dropdowns across the top of a 360px phone.
- **Redo**: One compact view/search bar + a single Filter & Sort bottom sheet, keeping the glass shelves immediately visible above the fold.
- **What felt risky for performance?** Loading `three.js` on initial page load or inside shelf tiles.
- **Redo**: Shelf tiles ALWAYS render static WebP images from `public/trophies/`. Live R3F `<Canvas>` loads via `next/dynamic` (`ssr: false`) **only** when the featured stage mounts after idle/interaction on desktop or inside the Inspect view on mobile.

## 5. Data Flow, Caching & Storage Architecture
- **Adapters**:
  - `src/lib/store/` — `SharedStore` interface (`Memory/SQLite` locally, `Redis`/Upstash REST via `REDIS_URL` in prod): SWR cache (`v1:` key prefix), negative caching (120s unknown user), distributed singleflight lock, per-IP (daily-salted hash) & global request budgets.
  - `src/lib/db/` — `Database` interface (`node:sqlite` locally at `data/retrocabi.db`, Postgres `pg` via `DATABASE_URL` in prod): versioned migrations for `accounts`, `challenges`, `sessions`, `opt_outs`.
  - `src/lib/ra/` — `RAClient` adapter (`LiveRAClient` hitting v1 API with max 3 concurrent, `Retry-After` backoff, `y=` redaction, Zod validation; `DemoRAClient` for clearly labeled demo mode & tests).
- **Initial `/u/[handle]` load** (never N+1):
  1. Check ULID opt-out blocklist.
  2. `API_GetUserProfile` (cached 5m; resolves ULID & case-normalized key).
  3. `API_GetUserAwards` (cached 5m) + paginated `API_GetUserCompletionProgress` (`c=500`, cached 5m).
  4. Non-blocking `API_GetUserSummary` (`g=0, a=0`, cached 5m) streamed via Suspense or fetched client-side so Rank never blocks first paint.
  5. Lazy queue for visible shelf tiles: `API_GetGame` (24h+ cache, box art + accent color extraction) & `API_GetAchievementDistribution` (`h=1`/`0`, `f=3`, 24h+ cache).
  6. Debounced (300ms, `AbortController`) focus preview & game page: `API_GetGameInfoAndUserProgress` + `API_GetGameProgression` (24h+ cache for progression).

## 6. Milestones
1. **M1 (Done)**: Repo memory, git, hooks, live RA API verification (`docs/API.md`, `docs/RESEARCH.md`, `docs/PLAN.md`).
2. **M2**: Scaffold Next.js 16.5.3 + Tailwind 4.3 + TS 5.9 + `src/lib/config.ts` + domain rules + RA client/cache/demo fixtures + unit tests.
3. **M3**: Procedural 3D trophy models + `scripts/render-trophies.ts` static PNG/WebP generator + self-hosted fonts + app icon + web manifest + CSS tokens.
4. **M4 (Deliberate Checkpoint)**: P0 UI (Landing, Profile Header, Glass Shelf Grid/List with virtualization, Focus Preview & Mobile Bottom Sheet, Game Page, Honest States, Keyboard/a11y). Run Playwright screenshots (desktop + phone) -> **pause and present artifact with `RequestFeedback: true` for user review**.
5. **M5**: P1 features (Motto Sign-in + DB migrations + session/CSRF/deletion, Chasing, Showcase/Title, Milestones + `#N` numbering, Almost There/Advisor, Stats Room/Trophy Log, New Since Last Visit, OG/Story/Mosaic share images & PNG downloads, Gamepad API).
6. **M6**: Ops, Legal, Security & Full Verification (`/privacy`, `/terms`, `THIRD_PARTY_NOTICES.md`, ULID opt-out blocklist, `/api/health`, `sitemap.xml`, `robots.txt`, `.github/workflows/ci.yml`, CSP/headers, 2+ Playwright visual review rounds across all 7 viewports + WebKit/Android/Firefox, Lighthouse, secret scan, `npm audit`, final README + artifact report).
