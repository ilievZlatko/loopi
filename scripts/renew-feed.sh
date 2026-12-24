#!/usr/bin/env bash
# Looks for newer timetable feeds (scripts/feeds.sh) and, when there is one,
# rebuilds the OpenTripPlanner graph and restarts OpenTripPlanner if it's
# running. Sofia's feed is new every day and downloads whole, about 22 MB.
# A city whose feed can't be fetched keeps the one it has.
#
# The streets stay as they are: after a feed adds stops further out, run
# `make data`.
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/.." && pwd)
COMPOSE=(docker compose -f "$ROOT/deploy/docker-compose.yml" --profile routing)
# shellcheck source=scripts/feeds.sh
. "$ROOT/scripts/feeds.sh"

for city in "${CITIES[@]}"; do
  if [ ! -f "$ROOT/data/otp/$city.osm.pbf" ]; then
    echo "No street map for $city yet. Run \`make data\` (or \`make bootstrap\`) first."
    exit 1
  fi
done

echo "Looking for newer timetables…"
newer=() failed=()
for city in "${CITIES[@]}"; do
  if result=$(fetch_feed "$city" "$ROOT/data/otp"); then
    [ "$result" = new ] && newer+=("$city")
  else
    failed+=("$city")
  fi
done

"$ROOT/scripts/feed-info.sh"
if [ ${#newer[@]} -eq 0 ]; then
  echo "No newer timetable yet."
else
  echo "New: ${newer[*]}. Rebuilding the routing graph (about a minute)…"
  cp "$ROOT/deploy/otp/build-config.json" "$ROOT/data/otp/build-config.json"
  "$ROOT/scripts/with-env.sh" "${COMPOSE[@]}" run --rm otp --build --save
  if [ -n "$("$ROOT/scripts/with-env.sh" "${COMPOSE[@]}" ps -q otp 2>/dev/null)" ]; then
    echo "Restarting OpenTripPlanner…"
    "$ROOT/scripts/with-env.sh" "${COMPOSE[@]}" up -d --wait --force-recreate otp
  fi
  echo "Done. Restart \`make dev\` (or the API) so it reads the new dates."
fi
if [ ${#failed[@]} -gt 0 ]; then
  echo "Not checked: ${failed[*]}. Try again later."
  exit 1
fi
