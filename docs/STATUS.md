# STATUS

Updated: 2026-12-26 (M6 Complete — Ready for Review)

## Done
- Repo memory, git, `.gitignore`, `.agents/skills/verify/`, `.agents/hooks.json`.
- Live RA API probe (all 10 endpoints 200 OK; `docs/API.md`, `docs/RESEARCH.md`, `docs/PLAN.md`, anonymized fixtures).
- Next.js 16.5.3 + React 19.3.1 + Tailwind 4.3.5 + TS 5.9.3 + `node:sqlite`/Postgres DB adapter + Memory/Redis REST store + central RA client (max 3 in-flight, `Retry-After`, singleflight lock, negative cache, `y=` redaction).
- Procedural lathe-turned 3D trophies (`platinum`, `completed`, `gold`, `silver`, `bronze`) + `scripts/render-trophies.ts` PNG/WebP renders + app icons + manifest.
- P0: Landing, Profile Header, Lit Glass Shelf (virtualized Grid + vertical List), Featured Stage (lazy R3F 3D on demand), Mobile Focus Bottom Sheet, Game Detail page, Honest States, Keyboard + Gamepad API + `aria-live`.
- P1: Optional motto sign-in (`/signin`, `/api/auth/*`, `/api/me/*`, CSRF, ULID blocklist), Chasing, Showcase, Milestones & `#N` numbering, Almost there, Stats Room & Trophy Log, New since last visit, 4 `next/og` PNG routes (shelf, trophy, story, Mastery Mosaic).
- Ops/Legal: `/privacy`, `/terms`, `THIRD_PARTY_NOTICES.md`, `/api/health`, `robots.txt` (does NOT disallow `/u/`), `sitemap.xml`, `.github/workflows/ci.yml`, `README.md`.
- Verified: `typecheck` PASS, `lint` 0 errors, Vitest `15/15` PASS, `next build` 0 warnings, Playwright `24/24` PASS (Chromium Desktop, WebKit iPhone, Chromium Android, Firefox Desktop), `npm audit` 0 vulnerabilities, `scan-secrets.mjs` PASS, 2 visual review rounds completed.

## In progress
- User review of final build artifact & screenshots.

## Next step
- Optional: run Lighthouse mobile audit, perform real-device QA checklist, and complete one live motto sign-in verification on a real RA account.

## Known bugs
- None.

## Open questions
- Configure prod env (`DATABASE_URL`, `REDIS_URL`, `REDIS_TOKEN`, `SESSION_SECRET`, `SITE_URL`, `CONTACT_EMAIL`, `TRUSTED_PROXY`) when deploying, and check in with `#coders` on the official RA Discord before heavy public traffic.
