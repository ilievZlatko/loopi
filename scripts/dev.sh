#!/usr/bin/env bash
# Everything the apps need, in one command (`make dev`): PostgreSQL and
# Mailpit, OpenTripPlanner (journeys and schedules) and Photon (place search)
# when their data is built, and the API, which restarts on change. Ctrl-C
# stops the API. The containers keep running; `make stop` stops them.
#
# On a fresh checkout, run `make bootstrap` first.
#
# LOOPI_HTTP_ADDR in .env sets the API's address (default 127.0.0.1:8080).
# With 0.0.0.0:8080 a phone on the same Wi-Fi can reach it too.
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/.." && pwd)

if [ -t 1 ]; then
  C_NOTE=$'\033[33m' RESET=$'\033[0m'
else
  C_NOTE='' RESET=''
fi
note() { echo "${C_NOTE}$*${RESET}"; }

if [ ! -f "$ROOT/.env" ]; then
  note "No .env yet: run \`make bootstrap\`, or \`cp .env.example .env\`."
  exit 1
fi
set -a
# shellcheck disable=SC1091
. "$ROOT/.env"
set +a
export LOOPI_HTTP_ADDR=${LOOPI_HTTP_ADDR:-127.0.0.1:8080}

if [ ! -d "$ROOT/node_modules" ]; then
  note "Dependencies aren't installed: run \`make bootstrap\` or \`pnpm install\`."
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
  note "Journeys and schedules are off: no routing graph. Run \`make bootstrap\` (or \`make data\` and \`pnpm routing:build\`)."
fi
if [ -d "$ROOT/data/photon/photon_data" ]; then
  PROFILES+=(--profile geocoder)
  # Our own Photon, unless .env points somewhere else.
  export LOOPI_PHOTON_URL=${LOOPI_PHOTON_URL:-http://127.0.0.1:2322}
else
  hint="\`make bootstrap\` (or \`scripts/fetch-geocoder.sh\` and \`pnpm geocoder:build\`) builds a local index."
  if [ -n "${LOOPI_PHOTON_URL:-}" ]; then
    note "Place search uses $LOOPI_PHOTON_URL. $hint"
  else
    note "Place search is off. $hint"
  fi
fi

echo "Starting the services…"
docker compose -f "$ROOT/deploy/docker-compose.yml" ${PROFILES[@]+"${PROFILES[@]}"} up -d --wait

echo "API: http://127.0.0.1:${LOOPI_HTTP_ADDR##*:}/v1/health · docs: /docs · email: http://127.0.0.1:8025"
cd "$ROOT/apps/api"
exec pnpm exec nest start --watch
