# Design & Engineering Plan — retrocabi.net

## 1. Visual Direction & Tokens
**Concept**: *A calm, modern trophy gallery.* Neutral charcoal graphite canvas, generous whitespace, single-axis hairline dividers, solid elevated panels (no nested boxes, no stacked `backdrop-filter`), and restrained metal tones. Copy stays short, direct, and human.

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
| `--color-platinum` | `#E3E9F2` | Mastered (mirror chrome) |
| `--color-completed` | `#A0AEBF` | Completed / Casual (frosted matte + explicit shape/label) |
| `--color-gold` | `#DCB65D` | Beaten Hardcore & Gold tier (25+ pts) |
| `--color-silver` | `#BAC3CF` | Beaten Casual & Silver tier (6–24 pts) |
| `--color-bronze` | `#BE8357` | Bronze tier (0–5 pts) |
| `--color-focus` | `#9FB6DA` | Subtle cool focus ring / fallback wash |

**Typography** (build-time self-hosted via `next/font/google`; dropped `Oxanium`):
- Display & UI: **Instrument Sans** (400, 500, 600, 700) with `tabular-nums` for counts, ranks, scores, and dates
- Monospace (verification codes, `#N`, ULIDs): **JetBrains Mono** (400, 500)

## 2. Unified Procedural 3D Trophy Family (`src/lib/trophy3d/geometry.ts`)
All five trophies share a smooth 96-segment circular architectural plinth in matte anodized charcoal (`#1B1D22`) sitting flush at `y = 0.000`, enforced by `normalizeHeightAndFloor()` and Vitest `Box3` assertions (`src/lib/trophy3d/geometry.test.ts`):

| Tier | Spec | Exact Height | Plinth Radius | Plinth Height | Silhouette & Finish |
|---|---|---:|---:|---:|---|
| `bronze` | `standard` | `1.750` | `0.56` | `0.26` | Fluted goblet cup, brushed bronze (`#BE8357`) |
| `silver` | `standard` | `1.750` | `0.56` | `0.26` | Fluted goblet cup, satin silver (`#BAC3CF`) |
| `gold` | `standard` | `1.750` | `0.56` | `0.26` | Twin-handled chalice cup, warm gold (`#DCB65D`) |
| `completed` | `grand` | `2.280` | `0.66` | `0.31` | Spire chalice + orbital collar, frosted matte (`#A0AEBF`) |
| `platinum` | `grand` | `2.280` | `0.66` | `0.31` | Identical grand silhouette, mirror chrome (`#E3E9F2`) |

Static assets (`scripts/render-trophies.ts`) share **one fixed camera** (`fov: 30, pos: [0, 1.48, 5.15], lookAt: [0, 1.08, 0]`) and warm-neutral softbox lighting. Rendering PNG/WebP images at equal box dimensions preserves the real `1.75 : 2.28` scale hierarchy in the UI and OG share cards. Zero external HDRI/CDN fetches.

## 3. Anti-Clutter Rules & Screen Architecture
- **No box soup**: replace nested bordered cards with open `#111214` canvas + single-axis `border-t`/`border-b` hairlines.
- **No overlapping shelf covers/trophies**: 3-col desktop / 2-col mobile gallery grid with explicit `gap-3` separation and razor-thin `.shelf-ledge` rail.
- **No stacked `backdrop-filter`**: `.panel` is solid `#17191D`; `.overlay-glass` blur is reserved strictly for sticky header and bottom navigation.
- **Unobstructed 3D toggle**: the `3D` button sits in the metadata caption line below the shelf ledge, never over the trophy plinth.
- **Concise human copy**: Landing headline `"RetroAchievements, displayed."`, `"Username"` + `"Open"`, `"Try demo"`, underline tabs (`All`, `Chasing`, `Unfinished`), `"View game"`, `"List view"` / `"Grid view"`, `"Shelf PNG"` / `"Mosaic PNG"` / `"Story PNG"`.

## 4. Performance & Data Flow Architecture
- **Window virtualization**: `ShelfClient` uses `useWindowVirtualizer` (eliminates nested inner scroll containers) with `O(1)` `indexByGameId` lookup (eliminates `O(N²)` `findIndex`), `ResizeObserver`-measured `scrollMargin`, and `min-h-[260px]` container stability.
- **On-demand ref-driven 3D**: `three` / R3F loads via `next/dynamic` (`ssr: false`) only after user clicks `3D`. `TrophyCanvas` uses `tiltRef` + damped `useFrame` calling `invalidate()` only while settling (`frameloop="demand"`, DPR ≤ 2, zero React `setState` on `pointermove`/`deviceorientation`).
- **Large achievement lists**: `.ach-row` uses `content-visibility: auto; contain-intrinsic-size: 0 92px;`.
- **Bundle & caching**: `experimental.optimizePackageImports` for `lucide-react`, `@base-ui/react`, and `motion`; immutable 1-year `Cache-Control` on `/trophies/:path*` and `/icons/:path*`.
- **RA API adapter (`src/lib/ra/`)**: SWR cache (`v1:` prefix), negative cache (120s unknown user), distributed singleflight lock, `MAX_IN_FLIGHT = 3` semaphore, parallel `API_GetUserCompletionProgress` pagination (`page 1..N`), `Retry-After` backoff, `y=` redaction, Zod schemas.
- **Storage & DB**: `src/lib/store/` (Memory locally / Redis REST prod) and `src/lib/db/` (`node:sqlite` locally / Postgres `pg` prod).

## 5. Milestones & Gate
1. **M1 (Done)**: Repo memory, git, safety hooks, live RA API verification (`docs/API.md`, `docs/RESEARCH.md`).
2. **M2 (Done)**: Next.js 16.5.3 + Tailwind 4.3 + TS 5.9 + domain rules + RA client/cache/demo fixtures + unit tests.
3. **M3 (Done)**: Procedural 3D trophy models + `render-trophies.ts` + manifest + icons.
4. **M4–M6 (Done)**: P0 + P1 features, optional motto sign-in, 4 `next/og` routes, legal/ops pages, CI, full verification.
5. **Pre-P2 Revision (Done)**: Unified round 3D plinths + exact `1.75`/`2.28` heights, calm graphite gallery redesign, concise copy, perf optimizations, Round 2 visual review, `28/28` 4-browser E2E pass.
6. **P2 (Held until approved)**: Compare two players, embeddable badge, optional themes, offline service worker.
