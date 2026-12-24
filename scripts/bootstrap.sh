#!/usr/bin/env bash
# One-time setup for a fresh checkout, safe to run again: it skips what's
# done. Creates .env, installs dependencies, starts the services, and fetches
# and builds the routing and place search data. Asks before each download.
#
#   make bootstrap                 ask before downloading
#   scripts/bootstrap.sh --yes     don't ask
#
# Then day to day: `make dev`.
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
if [ -f data/otp/graph.obj ] && [ -f data/otp/burgas.osm.pbf ]; then
  echo "The routing graph is built."
elif ! have osmium; then
  note "Skipped: needs osmium (brew install osmium-tool)."
  SKIPPED+=("routing")
else
  fetched=
  if [ -f data/otp/burgas.osm.pbf ]; then
    # The last file the script writes: everything is there.
    fetched=1
  elif ask "Download the four cities' timetables (about 26 MB, gtfs.sofiatraffic.bg and files.mobilitydatabase.org) and Bulgaria's OpenStreetMap streets (about 170 MB, download.geofabrik.de)?"; then
    scripts/fetch-data.sh && fetched=1
  else
    fetched=
  fi
  if [ -n "$fetched" ]; then
    echo "Building the routing graph (about a minute)…"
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
    scripts/fetch-geocoder.sh && fetched=1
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

echo
if [ ${#SKIPPED[@]} -gt 0 ]; then
  note "Skipped: ${SKIPPED[*]}. Run \`make bootstrap\` again to do them."
fi
echo "${C_STEP}Ready.${RESET} Day to day: make dev"
