#!/usr/bin/env bash
# Starts PostgreSQL and Mailpit, then runs the Go API and the Flutter app on
# an iOS simulator and an Android emulator at the same time, with one set of keys for hot reload.
#
# Settings (environment variables):
#   PLATFORMS     ios,android (default), or just one of them
#   IOS_SIM       simulator name or UDID (default: newest iPhone Pro)
#   ANDROID_AVD   emulator name (default: first one listed)
#   LOOPI_HTTP_ADDR  API address (default 127.0.0.1:8080)
#
# Simulators and emulators are left running on exit, so the next start is quick.
# Written for the bash that ships with macOS (3.2). Pipelines read their input
# to the end: with pipefail, an early exit would stop the script (SIGPIPE).
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/.." && pwd)

# Local settings, when there are any.
if [ -f "$ROOT/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  . "$ROOT/.env"
  set +a
fi
FLUTTER=${FLUTTER:-flutter}
PLATFORMS=${PLATFORMS:-ios,android}
IOS_SIM=${IOS_SIM:-}
ANDROID_AVD=${ANDROID_AVD:-}
export LOOPI_HTTP_ADDR=${LOOPI_HTTP_ADDR:-127.0.0.1:8080}
API_PORT=${LOOPI_HTTP_ADDR##*:}

WORK=$(mktemp -d "${TMPDIR:-/tmp}/loopi-dev.XXXXXX")
CHILD_PIDS=()
FLUTTER_TARGETS=()

if [ -t 1 ]; then
  BOLD=$'\033[1m' DIM=$'\033[2m' RESET=$'\033[0m'
  C_API=$'\033[36m' C_IOS=$'\033[35m' C_AND=$'\033[32m' C_WARN=$'\033[33m'
else
  BOLD='' DIM='' RESET='' C_API='' C_IOS='' C_AND='' C_WARN=''
fi

say()  { printf '%s==>%s %s\n' "$BOLD" "$RESET" "$*"; }
warn() { printf '%s==> %s%s\n' "$C_WARN" "$*" "$RESET" >&2; }
die()  { warn "$*"; exit 1; }

# prefix LABEL COLOUR: tags every line of output with the process it came from.
prefix() { awk -v p="$2[$1]$RESET " '{ print p $0; fflush() }'; }

wants() { case ",$PLATFORMS," in *",$1,"*) return 0 ;; esac; return 1; }

# tree PID: prints the process and everything it started.
tree() {
  local child
  for child in $(pgrep -P "$1" 2>/dev/null || true); do tree "$child"; done
  echo "$1"
}

cleanup() {
  trap - EXIT INT TERM
  echo
  say "Stopping"
  local pid i alive all=""
  # Collect the trees first: once a parent exits, its children can't be found.
  for pid in "${CHILD_PIDS[@]+"${CHILD_PIDS[@]}"}"; do
    all="$all $(tree "$pid")"
    kill -INT "$pid" 2>/dev/null || true
  done
  for i in $(seq 1 20); do
    alive=0
    for pid in "${CHILD_PIDS[@]+"${CHILD_PIDS[@]}"}"; do
      kill -0 "$pid" 2>/dev/null && alive=1
    done
    [ "$alive" = 0 ] && break
    sleep 0.25
  done
  # Whatever is left, such as Flutter's compiler, is stopped too.
  for pid in $all; do kill -TERM "$pid" 2>/dev/null || true; done
  wait 2>/dev/null || true
  rm -rf "$WORK"
}
trap cleanup EXIT
trap 'exit 130' INT TERM

# ---------------------------------------------------------------- API

start_services() {
  say "Starting PostgreSQL and Mailpit"
  docker compose -f "$ROOT/deploy/docker-compose.yml" up -d --wait >/dev/null ||
    die "Could not start the services. Is Docker running?"
}

start_api() {
  say "Building the API"
  (cd "$ROOT/backend" && go build -o "$WORK/api" ./cmd/api) || die "API build failed"

  if lsof -nP -iTCP:"$API_PORT" -sTCP:LISTEN >/dev/null 2>&1; then
    die "Port $API_PORT is already in use. Stop the other process or set LOOPI_HTTP_ADDR."
  fi

  say "Starting the API on $LOOPI_HTTP_ADDR"
  "$WORK/api" > >(prefix api "$C_API") 2>&1 &
  CHILD_PIDS+=($!)

  local i
  for i in $(seq 1 50); do
    if curl -fsS "http://127.0.0.1:$API_PORT/v1/health" >/dev/null 2>&1; then
      return 0
    fi
    kill -0 "${CHILD_PIDS[0]}" 2>/dev/null || die "The API exited during start-up"
    sleep 0.2
  done
  die "The API did not answer on /v1/health within 10 seconds"
}

# ---------------------------------------------------------------- iOS

ios_simulator_udid() {
  xcrun simctl list devices available -j | python3 -c '
import json, re, sys
wanted = sys.argv[1]
devices = json.load(sys.stdin)["devices"]
def version(runtime):
    return [int(n) for n in re.findall(r"\d+", runtime.split("iOS")[-1])]
phones = []
for runtime, items in devices.items():
    if ".iOS-" not in runtime:
        continue
    for d in items:
        if d["name"].startswith("iPhone"):
            phones.append((version(runtime), d))
if wanted:
    for _, d in phones:
        if wanted in (d["udid"], d["name"]):
            print(d["udid"]); sys.exit(0)
    sys.exit(1)
if not phones:
    sys.exit(1)
newest = max(v for v, _ in phones)
latest = [d for v, d in phones if v == newest]
pro = [d for d in latest if d["name"].endswith(" Pro")]
print((pro or latest)[0]["udid"])
' "$IOS_SIM"
}

start_ios() {
  command -v xcrun >/dev/null || { warn "Xcode not found, skipping iOS"; return; }
  local udid name
  udid=$(ios_simulator_udid) || {
    warn "No iOS simulator found${IOS_SIM:+ matching \"$IOS_SIM\"}, skipping iOS"
    return
  }
  name=$(xcrun simctl list devices | awk -v id="$udid" '!done && index($0, id) { sub(/^ +/, ""); sub(/ \(.*/, ""); print; done = 1 }')
  say "Booting the iOS simulator: $name"
  xcrun simctl bootstatus "$udid" -b >/dev/null
  # The window is optional: the simulator runs without it. Xcode 27 can ship
  # without Simulator.app; DeviceHub (com.apple.dt.Devices) shows simulators.
  open -b com.apple.iphonesimulator --args -CurrentDeviceUDID "$udid" 2>/dev/null ||
    open -b com.apple.dt.Devices 2>/dev/null ||
    warn "No Simulator or DeviceHub app found: the simulator runs without a window"
  FLUTTER_TARGETS+=("ios|$udid|http://127.0.0.1:$API_PORT|$C_IOS")
}

# ---------------------------------------------------------------- Android

android_sdk() {
  local dir
  for dir in "${ANDROID_HOME:-}" "${ANDROID_SDK_ROOT:-}" "$HOME/Library/Android/sdk"; do
    if [ -n "$dir" ] && [ -x "$dir/emulator/emulator" ] && [ -x "$dir/platform-tools/adb" ]; then
      echo "$dir"; return 0
    fi
  done
  return 1
}

running_emulator() { "$1" devices | awk '!done && /^emulator-[0-9]+\tdevice$/ { print $1; done = 1 }'; }

start_android() {
  local sdk adb emulator serial avd i
  sdk=$(android_sdk) || {
    warn "Android SDK not found, skipping Android (see tech-stack.md, section 12)"
    return
  }
  adb="$sdk/platform-tools/adb"
  emulator="$sdk/emulator/emulator"

  serial=$(running_emulator "$adb")
  if [ -z "$serial" ]; then
    avd=${ANDROID_AVD:-$("$emulator" -list-avds 2>/dev/null | head -n 1)}
    [ -n "$avd" ] || { warn "No Android emulator set up, skipping Android"; return; }
    say "Booting the Android emulator: $avd"
    # Started outside our process group so it keeps running after we stop.
    nohup "$emulator" -avd "$avd" -netdelay none -netspeed full >"$WORK/emulator.log" 2>&1 &
    for i in $(seq 1 120); do
      serial=$(running_emulator "$adb")
      [ -n "$serial" ] && break
      sleep 1
    done
    [ -n "$serial" ] || { warn "The Android emulator did not start, skipping Android"; return; }
  else
    say "Using the running Android emulator: $serial"
  fi

  for i in $(seq 1 180); do
    [ "$("$adb" -s "$serial" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && break
    sleep 1
  done
  # The emulator reaches the host's 127.0.0.1 through 10.0.2.2.
  FLUTTER_TARGETS+=("android|$serial|http://10.0.2.2:$API_PORT|$C_AND")
}

# ---------------------------------------------------------------- Flutter

start_flutter() {
  local target label device api colour
  say "Getting Flutter packages"
  (cd "$ROOT/apps/mobile" && "$FLUTTER" pub get >/dev/null) || die "flutter pub get failed"

  for target in "${FLUTTER_TARGETS[@]}"; do
    IFS='|' read -r label device api colour <<<"$target"
    say "Running the app on $label"
    (cd "$ROOT/apps/mobile" && exec "$FLUTTER" run -d "$device" \
      --dart-define=LOOPI_API_URL="$api" \
      ${LOOPI_GOOGLE_IOS_CLIENT_ID:+--dart-define=LOOPI_GOOGLE_IOS_CLIENT_ID="$LOOPI_GOOGLE_IOS_CLIENT_ID"} \
      ${LOOPI_GOOGLE_SERVER_CLIENT_ID:+--dart-define=LOOPI_GOOGLE_SERVER_CLIENT_ID="$LOOPI_GOOGLE_SERVER_CLIENT_ID"} \
      --pid-file "$WORK/$label.pid") </dev/null > >(prefix "$label" "$colour") 2>&1 &
    CHILD_PIDS+=($!)
  done
}

signal_apps() {
  local file sent=0
  for file in "$WORK"/*.pid; do
    [ -f "$file" ] || continue
    kill "-$1" "$(cat "$file")" 2>/dev/null && sent=1
  done
  [ "$sent" = 1 ] || warn "No app is ready yet"
}

help_keys() {
  printf '%s  r  hot reload   R  hot restart   q  quit   h  help%s\n' "$DIM" "$RESET"
}

any_flutter_running() {
  local pid
  for pid in "${CHILD_PIDS[@]:1}"; do
    kill -0 "$pid" 2>/dev/null && return 0
  done
  return 1
}

# ---------------------------------------------------------------- main

start_services
start_api
if wants ios; then start_ios; fi
if wants android; then start_android; fi
[ "${#FLUTTER_TARGETS[@]}" -gt 0 ] || die "No simulator or emulator available"
start_flutter
help_keys

while true; do
  if ! kill -0 "${CHILD_PIDS[0]}" 2>/dev/null; then die "The API stopped"; fi
  if ! any_flutter_running; then die "All Flutter runs have stopped"; fi
  key=''
  if [ -t 0 ]; then
    read -rsn1 -t 1 key || true
  else
    sleep 1
  fi
  case "$key" in
    r) say "Hot reload"; signal_apps USR1 ;;
    R) say "Hot restart"; signal_apps USR2 ;;
    q) exit 0 ;;
    h) help_keys ;;
  esac
done
