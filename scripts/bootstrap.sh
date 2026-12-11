#!/usr/bin/env bash
# One-time setup for a fresh checkout, safe to run again: it skips what's
# done. Creates .env, installs dependencies, starts the services, fetches
# and builds the routing and place search data, and builds the iOS
# development app. Asks before each download and before the iOS build.
#
#   pnpm bootstrap          ask before downloading or building
#   pnpm bootstrap --yes    don't ask
#
# Then day to day: `pnpm dev:ios` (or `pnpm dev`).
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/.." && pwd)
cd "$ROOT"
YES=
[ "${1:-}" = --yes ] && YES=1

if [ -t 1 ]; then
  C_STEP=$'\033[1;36m' C_NOTE=$'\033[33m' RESET=$'\033[0m'
else
  C_STEP='' C_NOTE='' RESET=''
fi
step() { echo; echo "${C_STEP}▸ $*${RESET}"; }
note() { echo "${C_NOTE}$*${RESET}"; }
have() { command -v "$1" >/dev/null 2>&1; }
ask() { # question → yes?
  [ -n "$YES" ] && return 0
  [ -t 0 ] || return 1
  local answer
  read -r -p "$1 [y/N] " answer
  [[ "$answer" =~ ^[Yy] ]]
}
SKIPPED=()

step "Tools"
want_node=$(cat .nvmrc)
if ! have node; then
  note "Node isn't installed. Install Node $want_node (for example with nvm: \`nvm install\`)."
  exit 1
elif [ "$(node -v)" != "v$want_node" ]; then
  note "Node is $(node -v); this project uses $want_node (\`nvm use\`). Carrying on."
fi
have docker || { note "Docker isn't installed: get Docker Desktop, then run this again."; exit 1; }
have osmium || note "osmium is missing, needed to cut the map for routing: brew install osmium-tool"
have zstd || note "zstd is missing, needed for the place search data: brew install zstd"
have xcrun || note "Xcode isn't installed: needed for the iOS app."
echo "Done."

step ".env"
if [ -f .env ]; then
  echo "Already there."
else
  cp .env.example .env
  echo "Created from .env.example."
fi

step "Dependencies"
pnpm install

step "Services (PostgreSQL, Mailpit)"
if ! docker info >/dev/null 2>&1; then
  [ "$(uname)" = Darwin ] && open -a Docker 2>/dev/null && note "Starting Docker Desktop…"
  for _ in $(seq 1 60); do
    docker info >/dev/null 2>&1 && break
    sleep 2
  done
fi
docker info >/dev/null 2>&1 || { note "Docker isn't running. Start Docker Desktop and run this again."; exit 1; }
pnpm services

step "Journeys and schedules (OpenTripPlanner)"
if [ -f data/otp/graph.obj ]; then
  echo "The routing graph is built."
elif ! have osmium; then
  note "Skipped: needs osmium (brew install osmium-tool)."
  SKIPPED+=("routing")
else
  fetched=
  if [ -f data/otp/varna.gtfs.zip ] && [ -f data/otp/varna.osm.pbf ]; then
    fetched=1
  elif ask "Download Varna's timetable (about 2 MB, files.mobilitydatabase.org) and Bulgaria's OpenStreetMap streets (about 170 MB, download.geofabrik.de)?"; then
    pnpm data && fetched=1
  else
    fetched=
  fi
  if [ -n "$fetched" ]; then
    echo "Building the routing graph (a few seconds)…"
    pnpm routing:build
  else
    SKIPPED+=("routing")
  fi
fi

step "Place search (Photon)"
if [ -d data/photon/photon_data ]; then
  echo "The place index is built."
elif ! have zstd; then
  note "Skipped: needs zstd (brew install zstd)."
  SKIPPED+=("place search")
else
  fetched=
  if [ -f data/photon/photon.jar ] && [ -f data/photon/bulgaria.jsonl ]; then
    fetched=1
  elif ask "Download Photon (about 100 MB, github.com/komoot/photon) and Bulgaria's places (about 50 MB, graphhopper.com)?"; then
    pnpm geocoder:data && fetched=1
  else
    fetched=
  fi
  if [ -n "$fetched" ]; then
    echo "Building the place index (about a minute)…"
    pnpm geocoder:build
  else
    SKIPPED+=("place search")
  fi
fi

step "iOS development app"
if ! have xcrun; then
  note "Skipped: needs Xcode."
  SKIPPED+=("iOS app")
elif ask "Build the iOS development app and install it on the simulator now (a few minutes)?"; then
  pnpm ios
else
  note "Skipped. Run \`pnpm ios\` once before \`pnpm dev:ios\`."
  SKIPPED+=("iOS app")
fi

echo
if [ ${#SKIPPED[@]} -gt 0 ]; then
  note "Skipped: ${SKIPPED[*]}. Run \`pnpm bootstrap\` again to do them."
fi
echo "${C_STEP}Ready.${RESET} Day to day: pnpm dev:ios  (or pnpm dev, then press i)"
