---
name: verify
description: >-
  Runs retrocabi.net verification checks: typecheck, lint, unit tests, production build,
  Playwright multi-viewport/touch/WebKit/Android/Firefox flows, screenshot visual inspection,
  security/header checks, secret-leak scan, and Lighthouse audit. Use before finishing a milestone
  or shipping changes; do not use for simple documentation edits.
---

# retrocabi.net Verification Skill

Run these checks in order and report exact pass/fail output without fabricating results.

## 1. Static & Unit Checks
```bash
npm run typecheck && npm run lint && npm test && npm run build
```

## 2. Secret-Leak Scan (prints pass/fail only)
```bash
node --env-file=.env.local .agents/skills/verify/scripts/scan-secrets.mjs
```
Never print the key value, even on a hit. Confirms zero occurrences in `.next/static`, logs, and full `git log -p`.

## 3. Dependency Audit
```bash
npm audit --audit-level=moderate
```

## 4. Playwright E2E, Edge Cases & Multi-Viewport Screenshots
```bash
npm run test:e2e
```
Captures screenshots at `360`, `390`, `768`, `844x390`, `1280`, `1280x720`, and `1920` px wide across landing, shelf (grid + list), focus preview/bottom sheet, game page, stats room, and sign-in modal.
- Open every captured screenshot with `read_file` to inspect layout, contrast, truncation, pixel-art scaling, safe areas, and typography.
- List concrete defects and fix them (at least two visual review rounds).
- Verify WebKit (iPhone profile) and Chromium (Android profile) touch flows, plus Firefox when installed.
- Confirm keyboard-only focus restoration, `aria-live` announcements, reduced motion (including `<ViewTransition>`), and `prefers-reduced-transparency`.

## 5. Bundle, Security Headers, OG & Health Checks
- Confirm `three` / `@react-three/fiber` are code-split out of the initial shelf JS bundle.
- Verify CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `COOP`, `frame-ancestors 'none'`, `Cache-Control: private, no-store` on `/api/auth/*` and `/api/me/*`, `robots.txt` NOT disallowing `/u/`, `<meta name="robots" content="noindex, nofollow">` on `/u/`, `/api/health`, `sitemap.xml`, and PNG OG/share routes.

## 6. Lighthouse Mobile (Shelf)
Target: Performance >= 90, Accessibility >= 95, CLS ~0, usable before 3D loads.
