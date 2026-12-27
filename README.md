<div align="center">
  <h1>retrocabi.net</h1>
  <p><strong>A calm, console-grade 3D trophy cabinet for RetroAchievements profiles.</strong></p>
  <p>
    <img src="https://img.shields.io/badge/Next.js-16.5-111214?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 16.5" />
    <img src="https://img.shields.io/badge/React-19.3-111214?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19.3" />
    <img src="https://img.shields.io/badge/TypeScript-5.9-111214?style=flat-square&logo=typescript&logoColor=3178C6" alt="TypeScript 5.9" />
    <img src="https://img.shields.io/badge/Three.js-0.188-111214?style=flat-square&logo=threedotjs&logoColor=white" alt="Three.js 0.188" />
    <img src="https://img.shields.io/badge/Playwright-32%2F32_passing-111214?style=flat-square&logo=playwright&logoColor=45BA4B" alt="Playwright 32/32 passing" />
    <img src="https://img.shields.io/badge/License-MIT-111214?style=flat-square" alt="MIT License" />
  </p>
  <p>
    <a href="#visual-showcase">Showcase</a> ·
    <a href="#engineering-highlights">Engineering</a> ·
    <a href="#architecture">Architecture</a> ·
    <a href="#quick-start">Quick Start</a> ·
    <a href="#verification">Verification</a>
  </p>
</div>

<br />

![retrocabi.net landing page displaying five unified procedural 3D trophies on a floating gallery shelf](docs/screenshots/hero.png)

<p align="center">
  <sub>Unofficial fan project — not affiliated with RetroAchievements or Sony Interactive Entertainment. No ads, trackers, passwords, or user API keys ever requested. Screenshots use copyright-free Demo Mode fixtures.</sub>
</p>

---

## Visual Showcase

### Trophy Shelf, Dual Progress Rings & Hover Tooltip
Full-width window-virtualized shelves (`4` columns desktop, `3` tablet, `2` mobile; `useWindowVirtualizer` + `O(1)` indexing) defaulted to **`RA display order`** grouped by **`Console`** with whole-group intact pagination and draft-apply filters. Tabs: **`All`**, **`Mastered`** (`Silver`/`Gold` beaten stars + `Platinum` + `Sapphire`), **`Incomplete`** (highest earned `Bronze`/`Silver`/`Gold` trophy beside box art), owner-only **`Chasing`** (deduplicated & library-validated), and **`Progress`** (RetroAchievements-style dual circular rings showing **`hc% | total%`** when mixed). Includes an opaque desktop Hover Tooltip, quick **`Pin`** (owner) + **`3D`** inspect modal, List View (cover art left, trophy right), and guest + owner **`Appearance`** themes.

![retrocabi.net shelf view with console-grouped continuous floating shelves and cover art](docs/screenshots/shelf.png)

### Game Detail & Achievement Ledger
Clean deduplicated metrics, `Default order` / `Earned first` / `Locked first` / `Rarest first` / `Highest points` sorting, `Missable`/`Story`/emerald **`Win condition`** tags, earned-only `Bronze`/`Silver`/`Gold` trophy art (never displayed on locked achievements), playtime, rarity denominators, and direct RetroAchievements game/forum links.

![retrocabi.net game detail page showing cover art, single-pedestal trophy shelf, and earned tier trophies](docs/screenshots/game.png)

### Shareable OG Export Suite
Server-rendered PNG exports via `next/og` (Satori): **Shelf Card** (`1200×630`), **Mastery / Box-Art Mosaic** (`1200×900`, with a live inline preview on `/stats` using optically centered trophy icons), and **Story Card** (`1080×1920`). Both Shelf and Story cards display earned mastery trophies ascending left-to-right (`Platinum → Sapphire`) on the floating shelf alongside inline-SVG Silver & Gold Star beaten counts, adapting cleanly for `0`, `1`, or `2` unlocked mastery tiers.

![retrocabi.net share suite showing Shelf OG card, Mastery Mosaic, and Story card](docs/screenshots/share-suite.png)

---

## Engineering Highlights

| Area | Implementation |
| :--- | :--- |
| **3D Pipeline (`models → renders → live 3D`)** | Seven procedural Three.js trophies defined once in `src/lib/trophy3d/geometry.ts`: standard chalices (`bronze = silver = gold = 1.750`), base-less floating 10-facet **Silver** (`beaten-casual`) and **Gold** (`beaten-hardcore`) stars (`1.040`, uniform scale, `floatOffsetY: 0.36`), and grand mastery spires (`platinum = sapphire = 2.280`, crystal & jewel-cobalt luster with iridescence & clearcoat), enforced by Vitest `Box3` invariants. Headless Chromium pre-renders transparent full-baseline WebP/PNG shelf snapshots **and** optically centered inline icons (`public/trophies/icons/`, stars scaled `86×86` for balanced visual weight); both the landing turntable and live `3D` inspect mode share clockwise rotation, spring hover bounce, feathered exact-color volumetric spotlights, and real Three.js colored `pointLight`s (`TROPHY_SPOTLIGHT` + leak-free memoized `isWebGLHardwareAvailable()`). `three.js` stays completely code-split out of initial `/u/[handle]` shelf loads. |
| **Performance & Virtualization** | `three.js` is completely code-split out of initial shelf loads (`~157–192 KB` JS, `10–11 KB` CSS transferred). `useWindowVirtualizer` renders only `~392` DOM nodes for a `1,050`-game profile; achievement rows use `content-visibility: auto`; stacked `backdrop-filter` blurs are eliminated. |
| **Resilient RA API Adapter** | All external requests sit behind `src/lib/ra/` with Zod runtime validation, `MAX_IN_FLIGHT = 3` concurrency semaphore, parallel completion pagination, singleflight deduplication, negative caching (`120s`), `Retry-After` backoff, `7d`-cached `?lite=1` box-art loading, and automatic `y=` secret redaction. |
| **Honest Domain Rules** | Translates API `softcore` to `Casual` in one place (`Hardcore` / `Casual` labels everywhere); builds counts strictly from `VisibleUserAwards` (never leaks hidden titles, while showing 0-trophy started games under `All`); excludes `Events`/`Hubs` (`IsGameSystem: false`); preserves set-updated trophies; keeps `Win condition` role tags distinct from point tiers; separates hardcore mastery and casual completion denominators verified live. |
| **Share, Compare, CI & OpenGraph** | Root `/opengraph-image` (`1200×630`) + four `next/og` PNG routes (Shelf, Trophy, Story, Trophy/Box-Art Mosaic) with Twitter `summary_large_image` tags, pure-SVG `/api/badge/[handle]`, side-by-side `/compare`, daily progress snapshots (`30d` deltas), capped 10-profile `/friends` watchlist, and least-privilege GitHub Actions CI (`.github/workflows/ci.yml`: typecheck, lint, test, build, secret scan, high audit, multi-browser Playwright E2E). |
| **Themes & Offline PWA** | Four calm shelf material themes (`vault`, `obsidian`, `brass`, `frost`), `Easy to finish` discovery filter, and a strict `public/sw.js` service worker that pre-caches static trophy assets while never caching `/api/` responses. |
| **Passwordless Auth & Security** | Zero-login browsing + durable `/u/<ULID>` links. Optional sign-in verifies account ownership via a single-use, 10-minute RA motto code (**never** passwords or Web API keys — RA Web API v1 does not bind keys to `z`, so accepting API keys would allow account takeover). Stores only ULID-keyed accounts, HMAC-hashed tokens, CSRF protection, `Cache-Control: private, no-store` on `/api/auth/*` & `/api/me/*`, strict CSP + SSRF image allowlist, and a server-side ULID opt-out blocklist. |

---

## Architecture

```mermaid
flowchart LR
  Browser["Browser / PWA"] --> Proxy["Next.js 16 Proxy (CSP + Handle Check)"]
  Proxy --> App["App Router RSC + API Handlers"]
  App --> Domain["Domain Engine (Awards · Tiers · Rarity)"]
  App --> OG["Satori OG PNG Suite (Shelf · Trophy · Story · Mosaic)"]
  App --> RA["RA API Adapter (Zod · Semaphore · Singleflight)"]
  RA --> Store["SharedStore (Memory / Redis REST)"]
  App --> DB["DurableDatabase (node:sqlite / Postgres)"]
  RA --> API["RetroAchievements Web API v1"]
  Browser -. "img-src allowlist" .-> Media["media.retroachievements.org"]
  Browser -. "on click: 3D" .-> Three["Lazy R3F + RoomEnvironment"]
```

---

## Quick Start

```bash
git clone https://github.com/sahilkamalny/retrocabi.git
cd retrocabi
npm install
cp .env.example .env.local
```

Set `RA_API_KEY` in `.env.local` (from **RetroAchievements → Settings → Keys**), or set `DEMO_MODE=true` to explore locally with zero API key.

```bash
npm run dev            # Start local dev server at http://localhost:3000
npm run render:trophies  # Optional: regenerate 3D WebP/PNG trophy assets & icons
```

### Environment Variables

| Variable | Purpose |
| :--- | :--- |
| `RA_API_KEY` | Server-only RetroAchievements Web API key |
| `DEMO_MODE` | Set `true` to run strictly on copyright-free Demo Mode fixtures |
| `SITE_URL` | Canonical origin (e.g. `https://retrocabi.net`) for metadata & OG URLs |
| `CONTACT_EMAIL` | Displayed on `/privacy` and `/terms` for removal/security requests |
| `DATABASE_URL` | Optional Postgres URL (defaults to local `node:sqlite` at `data/retrocabi.db`) |
| `REDIS_URL` / `REDIS_TOKEN` | Optional Upstash/Redis REST store for multi-instance cache & rate limits |
| `SESSION_SECRET` | Secret for HMAC-hashing sessions, motto codes, and daily-salted IP hashes |
| `TRUSTED_PROXY` | `vercel`, `cloudflare`, or `none` (prevents spoofed `x-forwarded-for`) |

---

## Verification

Every commit is validated against the full static, unit, build, security, and 4-browser E2E pipeline:

```bash
npm run typecheck && npm run lint && npm test && npm run build
DEMO_MODE=true npm run test:e2e
node --env-file=.env.local .agents/skills/verify/scripts/scan-secrets.mjs
npm audit --audit-level=moderate
```

| Check | Status |
| :--- | :--- |
| `tsc --noEmit` + `eslint .` | **PASS** (0 errors, 0 warnings) |
| Vitest unit, DB v3 & `Box3` geometry invariants | **20 / 20 PASS** |
| Playwright E2E (`Chromium`, `WebKit iPhone`, `Android`, `Firefox`) | **32 / 32 PASS** |
| Secret-leak scan + `npm audit --audit-level=moderate` | **PASS** (`0` vulnerabilities) |

---

## Documentation & Naming

- **Displayed brand**: `retrocabi.net` everywhere user-facing; **internal slug**: `retrocabi` for `package.json`, repository, folder, DB path, and storage keys.
- Licensed under the [MIT License](LICENSE). Reference docs: [`docs/PLAN.md`](docs/PLAN.md) · [`docs/RESEARCH.md`](docs/RESEARCH.md) · [`docs/API.md`](docs/API.md) · [`docs/DECISIONS.md`](docs/DECISIONS.md) · [`docs/STATUS.md`](docs/STATUS.md) · [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
- Before heavy public traffic, check in with **`#coders` on the official RetroAchievements Discord** regarding rate-limit etiquette.
