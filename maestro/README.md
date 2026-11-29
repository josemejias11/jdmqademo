# Maestro mobile flows (iOS Safari)

Six end-to-end flows that drive the web app in Mobile Safari on an iOS simulator:
login, create task, toggle task, filter tasks, delete task, logout.
They run locally only; there is no CI job for them.

## Prerequisites

- Xcode with an iOS simulator runtime installed (developed on iOS 27.2) and an "iPhone 17" device.
- Maestro: `brew install maestro`.
- JDK 17: `brew install openjdk@17`. The run script exports `JAVA_HOME` itself
  (`/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home`), so your shell setup is not needed
  when you use `npm run test:maestro`. For direct `maestro` commands, export it yourself.

## Running the suite

```bash
npm run test:maestro
```

The script (`scripts/maestro-ios.sh`):

1. boots the simulator (`SIM_DEVICE`, default `iPhone 17`; an already-booted device is fine) and opens Xcode's Device Hub (`Xcode.app/Contents/Applications/DeviceHub.app`) so the device is visible,
2. starts `npm run dev` only if `http://127.0.0.1:3001/api/health` is not already up, and stops exactly what it started on exit,
3. runs `maestro test maestro` and writes a JUnit report to `maestro/reports/report.xml` (git-ignored),
4. exits with Maestro's exit code.

Extra arguments are forwarded to Maestro, e.g. `npm run test:maestro -- --include-tags smoke`.
Use another device with `SIM_DEVICE="iPhone 17 Pro" npm run test:maestro`.

The suite runs the workspace directory (`maestro test maestro`), not `maestro/flows`.
Only the directory form applies `config.yaml` (flow order; tags live in each flow, and `--include-tags` works with either form). A full run takes about 3 minutes.

## Running one flow

With the dev servers and a booted simulator already running:

```bash
export JAVA_HOME=/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home PATH="$JAVA_HOME/bin:$PATH"
maestro test maestro/flows/01-login.yaml
```

Use `maestro studio` to inspect the Safari accessibility hierarchy and try commands interactively.

## Layout

- `config.yaml`: workspace config (flow order).
- `flows/01..06-*.yaml`: the flows. Each is independent, creates its own uniquely named task, and cleans up in `onFlowComplete`.
- `subflows/`: shared steps (open app, login, create, find and clean up a task).

## Known Safari quirks

- `clearState: true` fails on Safari because iOS will not uninstall it. Flows use `launchApp` with `stopApp: true`.
  Safari keeps localStorage across restarts, so the login subflow runs only when the login page is visible.
- iOS shows a system "Save Password?" sheet after login. It hides the page from the hierarchy,
  so the login subflow waits (bounded) for "Not Now" and taps it. Never tap "Never for This Website", which changes device state.
- Each web label and input pair is exposed twice with the same text. Index 0 is the label, index 1 is the input,
  so flows tap `index: 1`.
- `hideKeyboard` fails in Safari. Tap a non-interactive heading to blur a field instead.
- The search box value is itself visible text, so you cannot assert a searched title is hidden. Assert the empty state ("No tasks found") instead.
- `simctl boot` is headless. Xcode 27 no longer ships Simulator.app; the script opens Device Hub instead (skipped if it is not installed).
  Maestro and `simctl` work without the GUI.
- Maestro 2.x prints "Requested 1 shards, but it cannot be higher than the number of flows (0)" when running the directory form. It is harmless; the flows still run.

## Related: Playwright mobile visual baselines

The mobile Playwright projects (`iphone`, `pixel`) use visual snapshots stored under
`e2e/specs/mobile/mobile-visual.spec.ts-snapshots/` (iphone only). These baselines are git-ignored and local to each machine,
so generate them locally before relying on them:

```bash
npx playwright test --project=iphone e2e/specs/mobile/mobile-visual.spec.ts --update-snapshots
```

A bare `npx playwright test --update-snapshots` also rewrites the desktop baselines, so avoid it.
