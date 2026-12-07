#!/usr/bin/env bash
# Deletes the local database (the Docker volume) and starts it empty. Asks first.
set -euo pipefail
cd "$(dirname "$0")/.."
read -r -p "Delete all local Loopi data? [y/N] " answer
[ "$answer" = y ] || exit 1
scripts/with-env.sh docker compose -f deploy/docker-compose.yml down -v
scripts/with-env.sh docker compose -f deploy/docker-compose.yml up -d --wait
