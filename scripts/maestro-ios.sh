#!/usr/bin/env bash
# Runs the Maestro iOS (Safari) suite against the local dev servers.
# Boots the simulator, starts `npm run dev` only if the API is not already up,
# and tears down exactly what it started. Exit code is Maestro's.
set -euo pipefail

cd "$(dirname "$0")/.."

export JAVA_HOME="/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home"
export PATH="$JAVA_HOME/bin:$PATH"

SIM_DEVICE="${SIM_DEVICE:-iPhone 17}"
API_HEALTH_URL="http://127.0.0.1:3001/api/health"
FRONTEND_URL="http://127.0.0.1:3000"
REPORT_DIR="maestro/reports"

command -v maestro >/dev/null 2>&1 || {
  echo "error: 'maestro' not found on PATH. Install with: brew install maestro" >&2
  exit 127
}
xcrun simctl help >/dev/null 2>&1 || {
  echo "error: 'xcrun simctl' is unavailable. Install Xcode and its iOS simulator runtime." >&2
  exit 127
}
[ -x "$JAVA_HOME/bin/java" ] || {
  echo "error: JDK 17 not found at $JAVA_HOME. Install with: brew install openjdk@17" >&2
  exit 127
}

DEV_PID=""

# Kill a process and all of its descendants (npm -> concurrently -> vite/tsx -> node).
kill_tree() {
  local pid="$1" child
  for child in $(pgrep -P "$pid" 2>/dev/null || true); do
    kill_tree "$child"
  done
  kill "$pid" 2>/dev/null || true
}

cleanup() {
  if [ -n "$DEV_PID" ]; then
    echo "Stopping dev servers started by this script (pid $DEV_PID)..."
    kill_tree "$DEV_PID"
    wait "$DEV_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

echo "Booting simulator '$SIM_DEVICE'..."
if ! boot_out="$(xcrun simctl boot "$SIM_DEVICE" 2>&1)"; then
  case "$boot_out" in
    *"current state: Booted"*) ;; # already booted
    *)
      echo "error: could not boot simulator '$SIM_DEVICE': $boot_out" >&2
      exit 1
      ;;
  esac
fi
xcrun simctl bootstatus "$SIM_DEVICE" -b >/dev/null
# `simctl boot` is headless. Xcode 27 replaced Simulator.app with DeviceHub.app; open it so the device is visible.
DEVICE_HUB_APP="$(xcode-select -p)/../Applications/DeviceHub.app"
if [ -d "$DEVICE_HUB_APP" ]; then
  open "$DEVICE_HUB_APP" >/dev/null 2>&1 || true
fi

if curl -fsS "$API_HEALTH_URL" >/dev/null 2>&1; then
  echo "Dev servers already running; reusing them."
else
  echo "Starting dev servers..."
  npm run dev >/dev/null 2>&1 &
  DEV_PID=$!
  for _ in $(seq 1 60); do
    if curl -fsS "$API_HEALTH_URL" >/dev/null 2>&1 && curl -fsS "$FRONTEND_URL" >/dev/null 2>&1; then
      break
    fi
    kill -0 "$DEV_PID" 2>/dev/null || { echo "error: 'npm run dev' exited early." >&2; exit 1; }
    sleep 1
  done
  curl -fsS "$API_HEALTH_URL" >/dev/null 2>&1 && curl -fsS "$FRONTEND_URL" >/dev/null 2>&1 || {
    echo "error: dev servers did not become healthy within 60s." >&2
    exit 1
  }
fi

mkdir -p "$REPORT_DIR"

# Directory form so maestro/config.yaml (execution order, tags) is applied.
# Extra args (e.g. -e APP_URL=..., --include-tags smoke) are forwarded.
set +e
maestro test maestro --format junit --output "$REPORT_DIR/report.xml" "$@"
status=$?
set -e
exit "$status"
