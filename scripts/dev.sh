#!/usr/bin/env bash
# Everything for local development in one command: PostgreSQL and Mailpit,
# OpenTripPlanner (journeys and schedules) and Photon (place search) when
# their data is built, the NestJS API (restarts on change) and the Expo dev
# server. In the Expo terminal: i opens the iOS simulator, a the Android
# emulator, r reloads the app, q or Ctrl-C stops the API and Expo. The
# containers keep running; `pnpm services:stop` stops them.
#
#   pnpm dev           as above
#   pnpm dev:ios       and open the app on the iOS simulator
#   pnpm dev:android   and open the app on the Android emulator
#
# On a fresh checkout, run `pnpm bootstrap` first: it fetches the data, builds
# the routing graph and the place index, and builds the development app.
#
# Settings (environment variables, or .env):
#   LOOPI_HTTP_ADDR             API address (default 127.0.0.1:8080)
#   EXPO_PUBLIC_LOOPI_API_URL   the API as the app sees it (default: this Mac;
#                               10.0.2.2 on the Android emulator). `lan`, or a
#                               home-network address, follows this Mac's
#                               current address (scripts/lan-address.sh)
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/.." && pwd)
OPEN=
case "${1:-}" in
  "") ;;
  --ios) OPEN=--ios ;;
  --android) OPEN=--android ;;
  *)
    echo "Usage: scripts/dev.sh [--ios | --android]" >&2
    exit 2
    ;;
esac

if [ -t 1 ]; then
  C_API=$'\033[36m' C_NOTE=$'\033[33m' RESET=$'\033[0m'
else
  C_API='' C_NOTE='' RESET=''
fi
note() { echo "${C_NOTE}$*${RESET}"; }

if [ ! -f "$ROOT/.env" ]; then
  note "No .env yet: run \`pnpm bootstrap\`, or \`cp .env.example .env\`."
  exit 1
fi
set -a
# shellcheck disable=SC1091
. "$ROOT/.env"
set +a
export LOOPI_HTTP_ADDR=${LOOPI_HTTP_ADDR:-127.0.0.1:8080}
# shellcheck source=lan-address.sh
. "$ROOT/scripts/lan-address.sh"

if [ ! -d "$ROOT/node_modules" ]; then
  note "Dependencies aren't installed: run \`pnpm bootstrap\` or \`pnpm install\`."
  exit 1
fi

# Docker Desktop has to be running for the containers.
if ! docker info >/dev/null 2>&1; then
  if [ "$(uname)" = Darwin ] && open -a Docker 2>/dev/null; then
    note "Starting Docker Desktop…"
    for _ in $(seq 1 60); do
      docker info >/dev/null 2>&1 && break
      sleep 2
    done
  fi
  if ! docker info >/dev/null 2>&1; then
    note "Docker isn't running. Start Docker Desktop and try again."
    exit 1
  fi
fi

# The optional services start only when their data is built.
PROFILES=()
if [ -f "$ROOT/data/otp/graph.obj" ]; then
  PROFILES+=(--profile routing)
  feed_warning=$("$ROOT/scripts/feed-info.sh" --quiet || true)
  [ -z "$feed_warning" ] || note "$feed_warning"
else
  note "Journeys and schedules are off: no routing graph. Run \`pnpm bootstrap\` (or \`pnpm data\` and \`pnpm routing:build\`)."
fi
if [ -d "$ROOT/data/photon/photon_data" ]; then
  PROFILES+=(--profile geocoder)
  # Our own Photon, unless .env points somewhere else.
  export LOOPI_PHOTON_URL=${LOOPI_PHOTON_URL:-http://127.0.0.1:2322}
else
  hint="\`pnpm bootstrap\` (or \`pnpm geocoder:data\` and \`pnpm geocoder:build\`) builds a local index."
  if [ -n "${LOOPI_PHOTON_URL:-}" ]; then
    note "Place search uses $LOOPI_PHOTON_URL. $hint"
  else
    note "Place search is off. $hint"
  fi
fi

echo "Starting the services…"
docker compose -f "$ROOT/deploy/docker-compose.yml" ${PROFILES[@]+"${PROFILES[@]}"} up -d --wait

API_PID=
cleanup() {
  trap - EXIT INT TERM HUP
  if [ -n "$API_PID" ]; then
    pkill -TERM -P "$API_PID" 2>/dev/null || true
    kill -TERM "$API_PID" 2>/dev/null || true
    wait "$API_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM HUP

# The API's output, tagged, in the background.
(cd "$ROOT/apps/api" && pnpm exec nest start --watch 2>&1 | awk -v p="${C_API}[api]${RESET} " '{ print p $0; fflush() }') &
API_PID=$!

echo "Mailpit (email): http://127.0.0.1:8025 · API: http://${LOOPI_HTTP_ADDR}/v1/health"
echo "The app calls the API at ${EXPO_PUBLIC_LOOPI_API_URL:-this Mac (127.0.0.1:${LOOPI_HTTP_ADDR##*:}; 10.0.2.2 on Android)}"

# Expo in the foreground, so its keys work.
cd "$ROOT/apps/mobile"
if [ -n "$OPEN" ]; then
  note "Opening the development app. If it isn't installed yet, run \`pnpm ${OPEN#--}\` once."
  pnpm exec expo start --dev-client "$OPEN"
else
  pnpm exec expo start --dev-client
fi
