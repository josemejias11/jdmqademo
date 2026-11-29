# Mobile responsiveness and Maestro (iOS) — project report

Date: 2026-11-29 · Branch: `main` · Design: `docs/superpowers/specs/2026-11-29-mobile-responsive-maestro-design.md` · Plan: `docs/superpowers/plans/2026-11-29-mobile-responsive-maestro.md`

## Why

The Task Manager was desktop-first. The goal was to make it genuinely usable on a phone and to add a
credible Maestro suite, since Maestro is a common requirement in QA automation roles. The web app is
exercised in mobile Safari on an iOS Simulator (no native shell; that remains a possible phase 2).

## What was delivered

| Area              | Result                                                                                                                                                                                                  |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Responsive UI     | Below 768px the Tasks page renders cards (`TaskCard`) instead of the table, chosen in JS via `useIsMobile` so only one layout is in the DOM. Desktop table, `title`s and locators unchanged.            |
| Accessibility     | Icon-only buttons have `aria-label`s ("View details", "Edit task", "Delete task", "Mark as completed/pending"); touch targets are at least 44x44px on mobile.                                           |
| Playwright mobile | Projects `iphone` (WebKit, iPhone 14) and `pixel` (Chromium, Pixel 7); 10 layout specs (overflow, cards, names, touch targets, long title, empty states, resize, modal, logout); 3 iPhone visual specs. |
| Maestro suite     | 6 flows (login, create, toggle, filter, delete, logout) plus 5 subflows, run in iOS Simulator Safari. No coordinate taps.                                                                               |
| Run script        | `npm run test:maestro` boots the simulator, starts the app only if needed, runs the suite, writes a JUnit report to `maestro/reports/report.xml`, and cleans up what it started.                        |
| CI safety         | Mobile projects are isolated from the desktop projects, and the CI-only visual ignore applies to every project.                                                                                         |

## Verification (final state)

- Playwright `chrome` + `iphone` + `pixel`: 53 passed.
- Maestro: 6/6 flows passed on a cold start (about 2m50s), on a rerun against an already-running app,
  and with a stray task pre-seeded in the list.
- `npm run type-check` clean; `npm run lint` 0 errors (26 pre-existing warnings).
- `CI=true ... --list` shows no visual specs on any project.

## How it was built

Subagent-driven: five tasks, each implemented by a specialist agent (`web-engineer` for `src/`,
`qa-automation-engineer` for tests and Maestro), then reviewed for spec compliance and quality, then a
whole-branch review.

Issues the reviews caught and fixed:

- Overflow spec could pass before the page rendered, and the login page was never really measured.
- A filtered-empty spec asserted something already true from the empty initial state.
- Maestro login raced the iOS "Save Password?" sheet; the fix waits for the sheet first with a bounded timeout.
- Maestro cleanup could delete the wrong task; flow 04's filter assertions were vacuous.
- Project-level `testIgnore` silently replaced the CI-only visual ignore, which would have failed all three
  CI browser jobs on push.
- Flow 01 could pass without logging in because Safari keeps the session between runs.
- A README command that would have rewritten the desktop visual baselines.

## Decisions and trade-offs

- Mobile visual baselines are generated on macOS and gitignored, following the repo convention. A fresh
  clone must generate its own: `npx playwright test --project=iphone e2e/specs/mobile/mobile-visual.spec.ts --update-snapshots`.
- The suite is local-only: no Maestro CI job, because macOS runners cost more.
- The script runs `maestro test maestro` (directory form) so `config.yaml` flow order applies.
- Safari cannot use `clearState`, so login is conditional and flow 01 logs out first.

## Known gaps and follow-ups

- Flow 04's filter assertions have not been proven to fail against a deliberately broken filter.
- `index: 1` taps in the Safari subflows work around Safari exposing label and input twice.
- The `-e APP_URL=...` override has not been verified against the flows' own `env` blocks.
- Run-script edge cases: the reuse check tests only the API health URL; a bare SIGTERM is handled late.
- No mobile Playwright test for the actual delete (only cancel); Maestro flow 05 covers delete.
- `TaskCard` duplicates some table markup; the modal `max-width` rule is wrong between 576px and 767px.
- Android and a Capacitor native shell (phase 2) were not started.
