#!/usr/bin/env bash
# Looks for a newer Varna timetable feed and, when there is one, rebuilds the
# OpenTripPlanner graph from it and restarts OpenTripPlanner if it's running.
# Downloads only when the source has a newer file (about 2 MB).
#
# Source: Mobility Database mdb-3606, a copy of the operator's official feed
# on Bulgaria's national access point (sipbg.gov.bg). Its license is not
# confirmed yet: fine for local development, but it must be confirmed
# before release (project-scope.md, section 10).
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/.." && pwd)
FEED="$ROOT/data/otp/varna.gtfs.zip"
GTFS_URL=https://files.mobilitydatabase.org/mdb-3606/latest.zip
COMPOSE=(docker compose -f "$ROOT/deploy/docker-compose.yml" --profile routing)

if [ ! -f "$ROOT/data/otp/varna.osm.pbf" ]; then
  echo "No street map yet. Run \`pnpm data\` (or \`pnpm bootstrap\`) first."
  exit 1
fi

before=$(cksum <"$FEED" 2>/dev/null || true)
echo "Looking for a newer timetable…"
TMP="$FEED.download"
trap 'rm -f "$TMP"' EXIT
cp -p "$FEED" "$TMP" 2>/dev/null || true
curl -fsSL --retry 3 --remote-time -z "$TMP" -o "$TMP" "$GTFS_URL"

# Only take a file that is a readable feed with stops and times in it.
if ! unzip -l "$TMP" stops.txt stop_times.txt trips.txt routes.txt >/dev/null 2>&1; then
  rm -f "$TMP"
  echo "The downloaded file isn't a complete GTFS feed; keeping the current one."
  exit 1
fi
mv "$TMP" "$FEED"

"$ROOT/scripts/feed-info.sh" "$FEED"
if [ "$(cksum <"$FEED")" = "$before" ]; then
  echo "No newer timetable yet."
  exit 0
fi

echo "New timetable. Rebuilding the routing graph (a few minutes)…"
"$ROOT/scripts/with-env.sh" "${COMPOSE[@]}" run --rm otp --build --save
if [ -n "$("$ROOT/scripts/with-env.sh" "${COMPOSE[@]}" ps -q otp 2>/dev/null)" ]; then
  echo "Restarting OpenTripPlanner…"
  "$ROOT/scripts/with-env.sh" "${COMPOSE[@]}" up -d --wait --force-recreate otp
fi
echo "Done. Restart \`pnpm dev\` (or the API) so it reads the new dates."
