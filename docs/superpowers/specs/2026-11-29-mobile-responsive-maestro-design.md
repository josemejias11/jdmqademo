# Mobile responsiveness + Maestro (iOS) — design

Status: draft, awaiting approval

## Intent and why

The owner is building a QA-automation portfolio and a target job description lists
Maestro as a requirement. This repo is the demo app. Goal: make the web app genuinely
usable on a phone, then add a credible Maestro suite that runs on iOS Simulator.
The point is demonstrable Maestro skill, not a product need.

## Goals

- Phone-usable UI at 375-430px wide: no horizontal scroll, touch targets >= 44px.
- Maestro flows (login, create task, toggle, filter, delete) running on iOS Simulator
  against the web app in mobile Safari, with a one-command run script.
- Playwright mobile projects (iPhone / Pixel emulation) covering the new layout.
- Accessible names on controls so both Playwright and Maestro can target them.

## Non-goals

- Native app / Capacitor shell (phase 2, separate design, only after phase 1 works).
- Android (no Android SDK installed; owner chose iOS only for now).
- Redesign of desktop layout; visual identity changes.

## Anti-goals

- Flows that pass only via coordinates/`tapOn: point` hacks.
- Desktop regressions: existing Playwright desktop + visual snapshots must stay green.

## Findings that shape the work (from the repo)

- Viewport meta present; Bootstrap grid mostly fine; Login already responsive.
- `Tasks.tsx` table is only `table-responsive` (sideways scroll on phones). Row actions
  are icon-only buttons identified by `title` alone; the code has ~1 `data-testid`/
  `aria-label`. Maestro on iOS targets accessibility label/text, so these need labels.
- Delete confirmation is a hand-rolled modal (`modal show d-block`).
- Vite binds 127.0.0.1:3000; API on 3001. iOS Simulator shares the host network, so
  `http://127.0.0.1:3000` works from Safari in the simulator.
- **Blocker:** `xcrun simctl` is not available (only Command Line Tools, no full Xcode),
  and `maestro` is not installed. iOS Simulator cannot run until Xcode is installed.

## Approaches considered

1. Maestro vs mobile Safari/Chrome (web app as-is) — chosen for phase 1. Least setup;
   weaker/flakier because of browser chrome, and less common in real jobs.
2. Capacitor native shell + `launchApp` — closest to real Maestro usage; deferred to
   phase 2 (needs more setup). Chosen as the follow-up, not now.
3. Maestro web mode (desktop Chromium) — duplicates Playwright; rejected.
   Owner picked: responsive first, then (1), then optionally (2); iOS only.

## Design

Phase 0 — prerequisites (owner action): install Xcode + iOS runtime, `brew install maestro`
(needs Java), verify `xcrun simctl list` and `maestro --version`.

Phase 1 — responsive + accessibility (`src/`, owner of work: web-engineer):

- Tasks: below `md`, render each task as a card (title, truncated description, status
  toggle, actions) instead of the table; keep table at `md`+.
- Add `aria-label` (and stable `data-testid` where useful) to icon-only buttons,
  navbar toggler, status toggle, modal buttons.
- Touch targets: min 44x44 for action buttons on mobile; check navbar collapse,
  filters (stack full-width), TaskForm inputs, delete modal fit at 375px.
- No new dependencies; Bootstrap utilities + a small `@media` block in `App.css`.

Phase 2 — Playwright mobile coverage (`e2e/`, qa-automation-engineer):

- Add `iphone` (WebKit, `devices['iPhone 14']`) and `pixel` (Chromium) projects, scoped
  to a new `e2e/specs/mobile/` spec set (no horizontal overflow, card layout, nav
  collapse, create/delete task) plus mobile visual snapshots.

Phase 3 — Maestro (`maestro/`, qa-automation-engineer):

- `maestro/flows/*.yaml`: login, create-task, toggle-task, filter, delete-task, logout;
  shared `subflows/login.yaml`; `config.yaml`; env vars for base URL/credentials.
- Flows start with `openLink http://127.0.0.1:3000`, target by text/accessibility id.
- `scripts/maestro-ios.sh`: boot simulator, start app (reuse `npm run dev`), seed
  data, run `maestro test maestro/flows`, write JUnit/HTML report to `maestro/reports/`.
- `npm run test:maestro` wrapper; README section. No CI job (macOS runner cost);
  document as local-only unless the owner asks.

## Left to the builder

Breakpoint exact values, card visual styling, simulator device model, data-seeding
mechanism (existing in-memory API reset endpoint if present), report format.

## Risks

- Safari address bar / "Open in Safari" prompts can flake flows: mitigate with
  `launchApp` of Safari + `openLink`, explicit `extendedWaitUntil`.
- Mobile visual snapshots are platform-sensitive: generate them on this Mac only.
