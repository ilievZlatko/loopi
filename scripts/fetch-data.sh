#!/usr/bin/env bash
# Fetches the data OpenTripPlanner needs into data/otp/ (git-ignored), where
# `pnpm routing:build` reads it:
#   varna.gtfs.zip   Varna's timetable feed (Mobility Database mdb-3606)
#   varna.osm.pbf    OpenStreetMap streets, cut to the area the feed's stops cover
#
# The feed's license is not confirmed yet: fine for local development, but it
# must be confirmed before release (project-scope.md, section 10).
# OpenStreetMap data is © OpenStreetMap contributors, ODbL.
#
# Needs curl, unzip, python3 and osmium (`brew install osmium-tool`).
# Downloads again only when the source has a newer file.
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/.." && pwd)
DATA="$ROOT/data"
GTFS_URL=https://files.mobilitydatabase.org/mdb-3606/latest.zip
OSM_URL=https://download.geofabrik.de/europe/bulgaria-latest.osm.pbf
# Streets kept around the outermost stops, in degrees (0.02 is about 2 km).
MARGIN_DEG=0.02

mkdir -p "$DATA/otp" "$DATA/download"

fetch() { # url file
  echo "Fetching $1"
  curl -fsSL --retry 3 --remote-time -z "$2" -o "$2" "$1"
}

fetch "$GTFS_URL" "$DATA/otp/varna.gtfs.zip"
fetch "$OSM_URL" "$DATA/download/bulgaria.osm.pbf"

# The box around every stop in the feed, plus a margin.
BBOX=$(unzip -p "$DATA/otp/varna.gtfs.zip" stops.txt | python3 -c "
import csv, sys
rows = list(csv.DictReader(sys.stdin))
lats = [float(r['stop_lat']) for r in rows]
lons = [float(r['stop_lon']) for r in rows]
m = $MARGIN_DEG
print(f'{min(lons)-m:.4f},{min(lats)-m:.4f},{max(lons)+m:.4f},{max(lats)+m:.4f}')
")
echo "Cutting the map to $BBOX"
osmium extract --overwrite --strategy complete_ways --bbox "$BBOX" \
  -o "$DATA/otp/varna.osm.pbf" "$DATA/download/bulgaria.osm.pbf"

# OpenTripPlanner's defaults are fine for now; it needs the file to exist.
[ -f "$DATA/otp/build-config.json" ] || echo "{}" > "$DATA/otp/build-config.json"

ls -lh "$DATA/otp/varna.gtfs.zip" "$DATA/otp/varna.osm.pbf"
"$ROOT/scripts/feed-info.sh" "$DATA/otp/varna.gtfs.zip"
