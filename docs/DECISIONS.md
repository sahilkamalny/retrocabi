# DECISIONS

- 2026-12-26: Use `npm` + committed `package-lock.json` — `pnpm` is not installed in the workspace environment.
- 2026-12-26: Use `@base-ui/react` (`1.10.x`) for accessible headless primitives — officially renamed from `@base-ui-components/react` in v1.0, works cleanly with Tailwind v4.3.
- 2026-12-26: Add `.agents/hooks.json` `PreToolUse` guard blocking accidental `read_file`/shell dumps of `.env.local` — defense in depth alongside `AGENTS.md`.
- 2026-12-26: Store all RA API calls behind one adapter seam (`src/lib/ra/`) — enables future swap to RA v2 / OAuth 2.0 and clean unit/e2e fakes.
