# retrocabi.net

Turn any [RetroAchievements](https://retroachievements.org) profile into a calm, graphite trophy gallery with unified lathe-turned 3D trophies, rarity breakdowns, milestones, a chronological Trophy Log, shareable Mastery Mosaics, and optional passwordless motto sign-in.

> Unofficial fan project — not affiliated with RetroAchievements or Sony Interactive Entertainment. No ads, no trackers, no passwords or API keys ever requested.

## Features
- **Zero-login browsing & durable links**: open `/u/<username>` or `/u/<ULID>` (survives username renames).
- **Window-virtualized gallery shelf + list toggle**: tuned for 1,000+ game libraries (`useWindowVirtualizer`, `O(1)` indexing, `content-visibility: auto`), keyboard + touch + Gamepad API navigation.
- **Unified procedural 3D trophies**: smooth 96-segment circular plinth flush at `y = 0`, exact size tiers (`bronze = silver = gold = 1.750`, `completed = platinum = 2.280` with identical grand silhouette), rendered with one fixed camera. `three.js` / R3F loads only when clicking `3D` (ref-driven damped `useFrame`, `frameloop="demand"`).
- **Honest RA domain rules**: Casual (never Softcore), `VisibleUserAwards` only, Events (`ConsoleID: 101` / `IsGameSystem: false`) excluded, set-updated trophies preserved, RetroRatio multiplier, real distinct-player denominators.
- **Full game pages**: scannable vertical achievement list, `Unearned first` persisted sort, missable/progression/win tags, native-ratio art, `UserTotalPlaytime`, median times, and direct RA game/forum/achievement links.
- **Stats Room & Trophy Log**: milestones (`#1`, `#10`, `#25`, …), console & year charts, activity heatmap with streaks, hardcore share, hardest unlocks, and chronological unlock ledger.
- **Share & OG PNG exports**: Discord/Reddit link previews, shelf card (`1200×630`), single trophy (`1200×630`), Mastery Mosaic (`1200×900`), and story card (`1080×1920`).
- **Optional motto sign-in**: passwordless ownership proof checked fresh via `API_GetUserProfile`, ULID-keyed accounts, HMAC-hashed single-use challenges & sessions, CSRF protection, sign out everywhere, and permanent account deletion.

## Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and set your keys:
   ```bash
   cp .env.example .env.local
   ```
   Get your Web API key from **RetroAchievements → Settings → Keys** and place it in `RA_API_KEY`.
   (Or set `DEMO_MODE=true` to run with zero API key!)
3. Optional: regenerate pre-rendered 3D trophy assets & icons:
   ```bash
   npm run render:trophies
   ```
4. Start dev server:
   ```bash
   npm run dev
   ```

## Environment Variables
See [`.env.example`](./.env.example):
- `RA_API_KEY` — server-only RetroAchievements Web API key
- `SITE_URL` — canonical public origin (e.g. `https://retrocabi.net`) for `metadataBase` & OG previews
- `CONTACT_EMAIL` — displayed on `/privacy` and `/terms` for removal requests
- `DATABASE_URL` — optional Postgres connection string (defaults to zero-config local SQLite `data/retrocabi.db` via `node:sqlite`)
- `REDIS_URL` & `REDIS_TOKEN` — optional Upstash/Redis REST store for multi-instance cache, rate limits, and singleflight locks
- `SESSION_SECRET` — secret for HMAC-hashing session tokens, verification codes, and daily-salted visitor IPs (`openssl rand -hex 32`)
- `TRUSTED_PROXY` — `vercel`, `cloudflare`, or `none` (prevents blind `x-forwarded-for` spoofing)
- `DEMO_MODE` — `true` to force demo mode

## Verification Commands
```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
node --env-file=.env.local .agents/skills/verify/scripts/scan-secrets.mjs
npm audit --audit-level=moderate
```

## Deployment Notes
- Deploy to Vercel or any Node 24/25 host (`next build && next start`).
- Configure `DATABASE_URL`, `REDIS_URL`, `REDIS_TOKEN`, `SESSION_SECRET`, `SITE_URL`, `CONTACT_EMAIL`, and `TRUSTED_PROXY` in production.
- Before heavy public traffic (e.g., launching on r/RetroAchievements), check in with **`#coders` on the official RetroAchievements Discord** regarding rate-limit etiquette.
- Preview deploys automatically emit `X-Robots-Tag: noindex, nofollow`. Production `/u/` pages emit `noindex` while keeping `robots.txt` open so Discord/Reddit crawlers can read Open Graph tags.
