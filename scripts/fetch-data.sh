#!/usr/bin/env bash
# Puts the data OpenTripPlanner needs into data/otp/ (git-ignored), where
# `pnpm routing:build` reads it. For each city in scripts/feeds.sh:
#   <city>.gtfs.zip   its timetable feed
#   <city>.osm.pbf    OpenStreetMap streets, cut to the area the feed's stops cover
#
#   scripts/fetch-data.sh             download what's newer, then cut the streets
#   scripts/fetch-data.sh --offline   only cut the streets, from files already here
#
# OpenStreetMap data is © OpenStreetMap contributors, ODbL.
# Needs curl, unzip, python3 and osmium (`brew install osmium-tool`).
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/.." && pwd)
DATA="$ROOT/data"
OSM="$DATA/download/bulgaria.osm.pbf"
OSM_URL=https://download.geofabrik.de/europe/bulgaria-latest.osm.pbf
# Streets kept around the outermost stops, in degrees (0.02 is about 2 km).
MARGIN_DEG=0.02
# shellcheck source=scripts/feeds.sh
. "$ROOT/scripts/feeds.sh"

mkdir -p "$DATA/otp" "$DATA/download"

if [ "${1:-}" != --offline ]; then
  for city in "${CITIES[@]}"; do
    echo "Fetching $city's timetable"
    fetch_feed "$city" "$DATA/otp" >/dev/null
  done
  echo "Fetching $OSM_URL"
  curl -fsSL --retry 3 --remote-time -z "$OSM" -o "$OSM" "$OSM_URL"
fi

for city in "${CITIES[@]}"; do
  check_feed "$city" "$DATA/otp/$city.gtfs.zip"
  # The box around every stop in the feed, plus a margin.
  bbox=$(unzip -p "$DATA/otp/$city.gtfs.zip" stops.txt | python3 -c "
import csv, io, sys
rows = list(csv.DictReader(io.TextIOWrapper(sys.stdin.buffer, 'utf-8-sig')))
lats = [float(r['stop_lat']) for r in rows if r['stop_lat']]
lons = [float(r['stop_lon']) for r in rows if r['stop_lon']]
m = $MARGIN_DEG
print(f'{min(lons)-m:.4f},{min(lats)-m:.4f},{max(lons)+m:.4f},{max(lats)+m:.4f}')
")
  echo "Cutting $city's streets to $bbox"
  osmium extract --no-progress --overwrite --strategy complete_ways --bbox "$bbox" \
    -o "$DATA/otp/$city.osm.pbf" "$OSM"
done

cp "$ROOT/deploy/otp/build-config.json" "$DATA/otp/build-config.json"

ls -lh "$DATA"/otp/*.gtfs.zip "$DATA"/otp/*.osm.pbf
"$ROOT/scripts/feed-info.sh"
