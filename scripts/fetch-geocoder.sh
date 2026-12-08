#!/usr/bin/env bash
# Fetches what our own Photon (place search) needs into data/photon/
# (git-ignored), where `pnpm geocoder:build` reads it:
#   photon.jar             Photon itself, from its GitHub releases
#   bulgaria.jsonl         Bulgaria's places, from GraphHopper's weekly Photon dumps
#
# OpenStreetMap data is © OpenStreetMap contributors, ODbL.
#
# Needs curl, md5 and zstd (`brew install zstd`).
# Downloads the dump again only when the server has a newer one.
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/.." && pwd)
DIR="$ROOT/data/photon"
PHOTON_VERSION=1.3.0
JAR_URL="https://github.com/komoot/photon/releases/download/$PHOTON_VERSION/photon-$PHOTON_VERSION.jar"
DUMP_URL=https://download1.graphhopper.com/public/europe/bulgaria/photon-dump-bulgaria-1.0-latest.jsonl.zst

mkdir -p "$DIR"

if [ ! -f "$DIR/photon-$PHOTON_VERSION.jar" ]; then
  echo "Fetching Photon $PHOTON_VERSION"
  curl -fsSL --retry 3 -o "$DIR/photon-$PHOTON_VERSION.jar.part" "$JAR_URL"
  mv "$DIR/photon-$PHOTON_VERSION.jar.part" "$DIR/photon-$PHOTON_VERSION.jar"
fi
ln -sf "photon-$PHOTON_VERSION.jar" "$DIR/photon.jar"

echo "Fetching the Bulgaria dump"
curl -fsSL --retry 3 --remote-time -z "$DIR/bulgaria.jsonl.zst" -o "$DIR/bulgaria.jsonl.zst" "$DUMP_URL"
expected=$(curl -fsSL --retry 3 "$DUMP_URL.md5" | awk '{print $1}')
actual=$(md5 -q "$DIR/bulgaria.jsonl.zst")
if [ "$expected" != "$actual" ]; then
  echo "The dump's checksum doesn't match: delete data/photon/bulgaria.jsonl.zst and run again." >&2
  exit 1
fi

if [ ! -f "$DIR/bulgaria.jsonl" ] || [ "$DIR/bulgaria.jsonl.zst" -nt "$DIR/bulgaria.jsonl" ]; then
  zstd -dqf "$DIR/bulgaria.jsonl.zst" -o "$DIR/bulgaria.jsonl"
fi

echo "Done. Next: pnpm geocoder:build, then pnpm geocoder."
