# Research — retrocabi.net

Date: 2026-12-26

## 1. RetroAchievements API & Ecosystem Status
- Live probe completed against all 10 planned v1 endpoints; see [API.md](./API.md) for exact verified fields, casing, date formats, and the critical `API_GetAchievementDistribution` (`h=0` vs `h=1`) discovery.
- Anonymized JSON fixtures live in `src/lib/ra/__fixtures__/`.
- RA renamed **Softcore → Casual** in 2026 (including approved recompiled/decompiled PC ports) to avoid app-store friction with the word "softcore" while keeping gameplay rules distinct from Hardcore.
- **Official connection status**: RA is a non-profit, community-run open-source project (`github.com/RetroAchievements/RAWeb`). There is no official third-party partner badge or publicly open OAuth 2.0 flow yet (v1 is feature-frozen while v2 with OpenAPI/`X-API-Key` groundwork is built). Higher rate limits for public apps are requested via `#coders` on the official RA Discord.
- **Motto ownership check**: `api-docs.retroachievements.org/connect/standalone.html` covers standalone emulators/games (`/dorequest.php`), not web profile sign-in. Community tools (such as Retroshelf) verify ownership using a temporary code placed in the user's RA motto and read fresh via `API_GetUserProfile.php`.
- **Media CDN**: `media.retroachievements.org` serves PNGs with `access-control-allow-origin: *` and `cache-control: max-age=31536000` regardless of `Referer`, making direct `<img referrerPolicy="no-referrer">` optimal.

References:
- https://github.com/RetroAchievements/RAWeb
- https://github.com/RetroAchievements/api-docs
- https://www.npmjs.com/package/@retroachievements/api

## 2. Verified Stack Versions (December 2026)
| Package | Version | Notes |
|---|---|---|
| `next` | `16.5.3` | Latest patched LTS (>= `16.5.2` Dec 15 security release; `proxy.ts` is not an auth boundary) |
| `react` / `react-dom` | `19.3.1` | Stable `<ViewTransition>` (requires explicit `prefers-reduced-motion` CSS rule) |
| `typescript` | `5.9.3` | Compatible with `eslint-config-next@16.5.3` (`>=4.8.4 <6.1.0`; TS 7.x breaks ESLint peer deps) |
| `tailwindcss` / `@tailwindcss/postcss` | `4.3.5` | CSS-first `@theme`, built-in scrollbar/container utilities |
| `motion` | `15.0.3` | Import from `motion/react` |
| `three` | `0.188.0` | Procedural lathe-turned PBR trophies + `RoomEnvironment` |
| `@react-three/fiber` | `9.8.2` | React 19.3 compatible (`>=19 <19.4`) |
| `@react-three/drei` | `10.7.9` | `OrbitControls` (no CDN `preset` props; `RoomEnvironment` imported directly from `three`) |
| `@base-ui/react` | `1.10.0` | Renamed from `@base-ui-components/react` in v1.0 |
| `zod` | `4.6.7` | Runtime schema validation for RA payloads & API inputs |
| `@tanstack/react-virtual` | `3.15.4` | Virtualizes 1,000+ game libraries cleanly |
| `vitest` | `5.1.2` | Unit & security tests |
| `@playwright/test` | `1.66.1` | Automated multi-viewport, touch, WebKit/Android/Firefox tests |
| `sharp` | `0.35.6` | Server-side accent extraction & PNG conversion for `next/og` |
| `lucide-react` | `1.96.0` | Crisp minimal UI icons (never emoji) |
| `node:sqlite` | built-in (Node 25) | Zero-native-build local SQLite durable DB fallback; Postgres adapter behind `src/lib/db/` |

## 3. Market & UX Study
- **RetroAchievements.org native profile**: rich data and community ethos, but award walls are flat small badges with little visual staging, no customizable trophy cabinet, and utilitarian mobile scanning.
- **Cheevodex (`github.com/yozuryu/cheevodex`)**: open-source PWA turning an RA profile into a numbered "game dex" with completion rings, heatmaps, backlog, and a **friends' activity timeline**.
- **Wasabi (`github.com/Gaalpos/wasabi`)**: open-source companion featuring profile stats, mastery badge walls, recent unlocks, and **"Want to Play"** tracking.
- **stphn/retro (`github.com/stphn/retro`)**: Flask web app + CLI dashboard with cached progress and an **"Easy to Master" console finder**.
- **Achievement Scavenger (`github.com/batureren/achievement-scavenger`)** & **RetroAchievements Layout Manager (`github.com/Colossus-Gaming/retroachievements-layout-manager`)**: desktop/OBS live overlays for streaming.
- **MasteryHub (`ramasteryhub.com`)**: beloved for shareable box-art **Mastery Mosaics / Icon Walls**, `#1, #2…` mastery numbering, RetroRatio overlays, single-game cards, and zero-login privacy. Missing: live 3D trophy stage, full game achievement pages, beaten/casual clarity, stats room, controller support, and cross-device saved showcases.
- **RA Tracker / RetroStats / Archeevos**: praised for mobile progress tracking, missable/progression tags, and timelines. Users repeatedly wish for cleaner beaten-vs-mastered separation, stability across API changes, and quick links to guides/comments (which read-only v1 APIs should link out to).
- **Exophase**: strong cross-platform stats, but aggregates everything into dense chronological lists with frequent community requests for customizable showcase cabinets and hack/subset clarity.
- **PSNProfiles**: gold standard features hunters love — **Trophy Cabinet**, **Milestones** (1st, 10th, 50th, 100th Plat), **Profile Completion %**, **Trophy Advisor** (what to finish next), and **Trophy Log** (chronological timestamped feed).
- **PS5 vs. PS4 Trophy UI backlash**: PS5's launch horizontal-only trophy cards looked slick in screenshots but frustrated hunters during real scanning, and filter resets per game drove users crazy until Sony restored vertical lists. **Takeaway**: use horizontal/cinematic polish for the **featured shelf stage**, and give **vertical list view + persisted sort/filter** for scanning 1,000+ games and game trophy lists.

## 4. How `retrocabi.net` Stands Out (and Honest P2+ Gaps)
1. Calm graphite gallery presence (physical wall-mounted shelves + unified lathe-turned PBR 3D trophies + 1:1 `RoomEnvironment` live 3D) without cloning Sony branding.
2. Honest, zero-fluff RA domain fidelity (Casual vs. Hardcore, hidden/event filtering, set-updated retention, RetroRatio, real denominators).
3. Combines zero-login instant sharing (username or durable ULID) + optional passwordless motto sign-in (never asking for users' personal API keys!) + full 4-route OG export suite (`shelf`, `trophy`, `story`, `mosaic`).
4. **Honest gaps vs. competitors (good P2+ targets)**:
   - Toggle between **3D trophy mosaic** and **real box-art mosaic** (`MasteryHub`).
   - **Friends' activity / head-to-head compare** (`Cheevodex`).
   - **"Easy to Master" console/median-time discovery** (`stphn/retro`).
   - **Want-to-Play / Backlog curation** (`Wasabi`).
   - **Embeddable SVG/PNG badges & OBS stream overlay** (`retroachievements-layout-manager`).
5. Note on future app stores: Apple Guideline 5.2 actively rejects retro companion apps showing copyrighted game art; Guideline 4.2 rejects thin web wrappers. Ship web + installable PWA first.
