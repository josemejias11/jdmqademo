# Mobile Responsiveness + Maestro (iOS) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Task Manager usable on phones, cover it with Playwright mobile projects, and add a Maestro suite that runs on iOS Simulator against mobile Safari.

**Architecture:** Below Bootstrap `md` (768px) the Tasks page renders cards instead of the table, chosen in JS (one DOM only, so existing `tbody tr` / `getByText` locators never see duplicates). Icon buttons get `aria-label`s (keeping their `title`s, which desktop POMs use). Maestro flows live in `maestro/` and are driven by one shell script.

**Tech Stack:** React 18, Bootstrap 5, Vite, Playwright 1.61 (`devices['iPhone 14']`, `devices['Pixel 7']`), Maestro 2.13.0, Xcode iOS 27.2 Simulator, OpenJDK 17.

**Spec:** `docs/superpowers/specs/2026-11-29-mobile-responsive-maestro-design.md`

## Global Constraints

- Phone range: 375–430px wide; no horizontal page scroll; touch targets >= 44x44px on mobile.
- Mobile breakpoint is Bootstrap `md`: mobile = `max-width: 767.98px`.
- No new npm dependencies. Bootstrap utilities + one small `@media` block in `src/App.css`.
- iOS only. No Android, no Capacitor, no Maestro CI job.
- Desktop behaviour unchanged: existing Playwright specs and visual snapshots stay green. Keep every existing `title` attribute and the `tbody tr` table structure at `md`+.
- Maestro flows must not use coordinate taps (`point:`). Target by text / accessibility id.
- Default simulator: iPhone 17 (iOS 27.2). App URL `http://127.0.0.1:3000`, API `http://127.0.0.1:3001`, user `admin` / `changeme`.
- `JAVA_HOME=/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home` must be set by the run script itself.
- Subagent routing (AGENTS.md): `src/` -> `web-engineer`; `e2e/`, `maestro/`, run script -> `qa-automation-engineer`.

## Review Focus

1. A long unbroken task title (e.g. 80 chars, no spaces) must wrap/truncate inside the card with no horizontal scroll.
2. Empty state ("No tasks found") and an active search/filter must look right on phone width.
3. Rotating/resizing across 768px swaps table <-> cards without losing the search text or filter.
4. The delete confirmation modal fits at 375px, and both Cancel and Delete are tappable.
5. After opening the collapsed navbar, Logout is reachable and works on a phone.
6. A failed Maestro run must not poison the next one (leftover tasks): flows use unique titles and clean up after themselves.

---

### Task 1: Playwright mobile projects + failing mobile specs (qa-automation-engineer)

**Files:**

- Modify: `playwright.config.ts` (projects array, ~line 66-82)
- Create: `e2e/specs/mobile/mobile-layout.spec.ts`

**Interfaces:**

- Produces: projects `iphone` (`devices['iPhone 14']`, WebKit) and `pixel` (`devices['Pixel 7']`, Chromium) with `testMatch: '**/specs/mobile/**/*.spec.ts'`; existing `chrome`/`firefox`/`webkit` projects gain `testIgnore: '**/specs/mobile/**'`. Spec uses existing fixtures (`withLogin`, `tasksPage`, `dashboardPage` from `@fixtures/test-fixtures`).

- [ ] **Step 1: Add the two projects and the `testIgnore` on desktop projects.** Mobile projects must not run the api/visual/smoke specs.
- [ ] **Step 2: Write failing specs in `mobile-layout.spec.ts`**, one `test` each:
  - `no horizontal overflow on every page`: for `/login`, `/dashboard`, `/tasks`, `/tasks/new`: `document.documentElement.scrollWidth <= window.innerWidth`.
  - `tasks render as cards, not a table, on mobile`: after creating a task, `page.locator('table')` count is 0 and `getByTestId('task-card')` count is 1.
  - `icon buttons have accessible names`: `getByRole('button', { name: 'Delete task' })`, `'Edit task'`, `'View details'`, and `'Mark as completed'` are each visible for the task.
  - `touch targets are at least 44px`: bounding box of those four buttons has width and height >= 44.
  - `long unbroken title does not overflow` (Review Focus 1): create a task with an 80-char title with no spaces; overflow assertion as above.
  - `empty state and filtered-empty state fit` (Review Focus 2): search for a nonsense term; "No tasks found" visible and no overflow.
  - `viewport resize swaps layout and keeps filter` (Review Focus 3): set 375px, click Pending, type search text; `page.setViewportSize({ width: 1024, height: 768 })` -> table visible, cards gone, search input value and Pending selected unchanged; resize back -> cards.
  - `delete modal fits and is dismissible` (Review Focus 4): open delete modal; both `Cancel` and `Delete` buttons are fully inside the viewport (bounding box within `window.innerWidth/innerHeight`); Cancel closes it.
  - `logout reachable from collapsed navbar` (Review Focus 5): click `getByRole('button', { name: 'Toggle navigation' })`, click `Logout`, expect URL `/login`.
- [ ] **Step 3: Run and verify they fail for the right reasons.**
      Run: `npx playwright test --project=iphone --project=pixel e2e/specs/mobile`
      Expected: FAIL (no `task-card`, buttons not found by name, overflow/targets) — not config or import errors.
- [ ] **Step 4: Verify desktop is untouched.** Run: `npx playwright test --project=chrome --list | grep -c mobile` Expected: `0`.
- [ ] **Step 5: Commit** — `git add playwright.config.ts e2e/specs/mobile && git commit -m "test(mobile): add iphone/pixel projects and failing mobile layout specs"`

---

### Task 2: Responsive Tasks page and accessible controls (web-engineer)

**Files:**

- Create: `src/utils/useIsMobile.ts`, `src/components/TaskCard.tsx`
- Modify: `src/pages/Tasks.tsx` (table at ~201-262; filters ~121-170; modal ~265-290), `src/components/Navigation.tsx`, `src/components/TaskForm.tsx`, `src/pages/Dashboard.tsx` (only if Task 1 overflow specs fail there), `src/App.css`

**Interfaces:**

- Produces: `useIsMobile(): boolean` (matchMedia `(max-width: 767.98px)`, subscribes to `change`, SSR-safe default `false`); `TaskCard` props `{ task: Task; onToggle(id: string): void; onDelete(id: string): void }` rendering `data-testid="task-card"`, title, truncated description, and the same four actions as the table. Task type from `src/types.ts`.

- [ ] **Step 1: Implement `useIsMobile` in `src/utils/useIsMobile.ts`.**
- [ ] **Step 2: Implement `TaskCard`.** Reuse the table's handlers; actions use `navigate` for view/edit like the table. Title uses `overflow-wrap: anywhere` (Review Focus 1).
- [ ] **Step 3: In `Tasks.tsx` render `TaskCard` list when `useIsMobile()` else the existing table.** Search/filter state stays in `Tasks` so a viewport swap keeps it (Review Focus 3). Filters stack full-width on mobile (`flex-column flex-sm-row` on the button group).
- [ ] **Step 4: Add `aria-label` to every icon-only button** (view "View details", edit "Edit task", delete "Delete task", toggle "Mark as completed"/"Mark as pending", modal close "Close"), keeping existing `title`s. Add `aria-label`/associated `<label>` checks for Login and TaskForm inputs if missing.
- [ ] **Step 5: Touch targets and modal** in `App.css` under `@media (max-width: 767.98px)`: `.btn` min-height/min-width 44px for action buttons, modal dialog margin so it fits 375px, `.navbar-toggler` >= 44px.
- [ ] **Step 6: Run mobile specs.** `npx playwright test --project=iphone --project=pixel e2e/specs/mobile` Expected: all PASS. Fix any page-level overflow the specs reveal (Dashboard stat cards, TaskDetail) with Bootstrap utilities.
- [ ] **Step 7: Run the desktop regression.** `npm run lint && npm run type-check && npx playwright test --project=chrome --project=webkit --grep-invert visual` Expected: PASS.
- [ ] **Step 8: Commit** — `git commit -am "feat(ui): responsive task cards, accessible icon buttons, touch targets"` (add new files first).

---

### Task 3: Mobile visual snapshots (qa-automation-engineer)

**Files:**

- Create: `e2e/specs/mobile/mobile-visual.spec.ts` (snapshots land under its `-snapshots` dir, gitignored per `.gitignore`)

**Interfaces:**

- Consumes: Task 1 projects, Task 2 UI. Existing visual spec in `e2e/specs/visual/visual-regression.spec.ts` for the pattern.

- [ ] **Step 1: Write tests** `mobile login`, `mobile tasks list with cards`, `mobile delete modal` using `toHaveScreenshot` with the same options as the desktop visual spec.
- [ ] **Step 2: Generate baselines.** `npx playwright test --project=iphone e2e/specs/mobile/mobile-visual.spec.ts --update-snapshots`, then re-run without the flag. Expected: PASS twice (stability).
- [ ] **Step 3: Note in the spec file header that baselines are macOS-generated** (spec Risks).
- [ ] **Step 4: Commit** the spec.

---

### Task 4: Maestro flows (qa-automation-engineer)

**Files:**

- Create: `maestro/config.yaml`, `maestro/subflows/login.yaml`, `maestro/subflows/open-app.yaml`, `maestro/flows/01-login.yaml`, `02-create-task.yaml`, `03-toggle-task.yaml`, `04-filter-tasks.yaml`, `05-delete-task.yaml`, `06-logout.yaml`

**Interfaces:**

- Consumes: Task 2 accessible names ("Delete task", "Mark as completed", "Toggle navigation", …). Env vars `APP_URL` (default `http://127.0.0.1:3000`), `USERNAME`, `PASSWORD`.
- Produces: flows runnable with `maestro test maestro/flows`; `open-app` = launch `com.apple.mobilesafari` + `openLink: ${APP_URL}`; `login` = fill username/password, tap Login, assert "My Tasks"/Dashboard visible.

- [ ] **Step 1: Boot simulator and verify the toolchain.**
      Run: `xcrun simctl boot "iPhone 17"; open -a Simulator; maestro --version` Expected: `2.13.0`.
- [ ] **Step 2: Write `open-app` and `login` subflows and `01-login.yaml`; run it.** Use `maestro studio` or `maestro hierarchy` to find how Safari exposes the form fields; target by label/text, never `point:`.
      Run: `JAVA_HOME=... maestro test maestro/flows/01-login.yaml` Expected: PASS.
- [ ] **Step 3: Write flows 02–06.** Each: runs `open-app` + `login`, uses a unique title (`evalScript: ${output.title = 'Maestro ' + Date.now()}`), asserts, then cleans up its own task (Review Focus 6) so reruns and failures don't leak data. 04 asserts Pending/Completed filters show/hide the right task; 05 asserts the delete modal (Confirm Delete -> Delete) removes it; 06 opens the navbar toggle and logs out.
- [ ] **Step 4: Run the whole suite twice back-to-back.** `maestro test maestro/flows` Expected: 6/6 PASS both times (idempotent).
- [ ] **Step 5: Add `config.yaml`** (flow ordering, tags `smoke` for 01/02) and commit.

---

### Task 5: Run script, npm wiring, docs (qa-automation-engineer)

**Files:**

- Create: `scripts/maestro-ios.sh`, `maestro/README.md`
- Modify: `package.json` (add `"test:maestro": "bash scripts/maestro-ios.sh"`), `.gitignore` (add `maestro/reports/`), `AGENTS.md` (Common Commands line)

**Interfaces:**

- Consumes: Task 4 flows. Produces: `npm run test:maestro` -> exit code from Maestro, JUnit report at `maestro/reports/report.xml`.

- [ ] **Step 1: Write `scripts/maestro-ios.sh`** (`set -euo pipefail`): export `JAVA_HOME`; fail with a clear message if `maestro` or `xcrun simctl` is missing; boot `${SIM_DEVICE:-iPhone 17}` if not booted; start `npm run dev` in the background only if `http://127.0.0.1:3001/api/health` isn't already up, and kill it on exit via `trap`; wait for health; run `maestro test maestro/flows --format junit --output maestro/reports/report.xml`.
- [ ] **Step 2: Run it from a cold state** (simulator shut down, dev server stopped). `npm run test:maestro` Expected: simulator boots, app starts, 6/6 PASS, report file exists, no leftover node processes (`lsof -i :3000` empty).
- [ ] **Step 3: Write `maestro/README.md`** (prereqs: Xcode, `brew install maestro`, JDK 17; how to run one flow; `maestro studio`; known Safari quirks) and the `AGENTS.md` line.
- [ ] **Step 4: Final verification.** `npm run lint && npm run format:check && npm run type-check && npm run test:e2e:smoke` Expected: PASS.
- [ ] **Step 5: Commit** — `git add scripts maestro package.json .gitignore AGENTS.md && git commit -m "feat(maestro): iOS run script, npm script and docs"`

---

## Self-review notes

- Spec coverage: responsive + a11y (T2), Playwright mobile projects (T1, T3), Maestro flows login/create/toggle/filter/delete (+logout) (T4), run script + `npm run test:maestro` + README (T5), Phase 0 prerequisites done and verified in session. Non-goals (Capacitor, Android, CI) are absent.
- Naming is consistent across tasks: `useIsMobile`, `TaskCard`, `data-testid="task-card"`, project names `iphone`/`pixel`, accessible names "Delete task" / "Edit task" / "View details" / "Mark as completed" / "Toggle navigation".
- Risk: Safari's accessibility tree may expose web inputs differently than expected; Task 4 Step 2 resolves selectors empirically before the rest are written.
