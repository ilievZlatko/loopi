#!/usr/bin/env bash
# Runs a command with the settings in the repository's .env, if there is one.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
if [ -f "$ROOT/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  . "$ROOT/.env"
  set +a
fi
# shellcheck source=lan-address.sh
. "$ROOT/scripts/lan-address.sh"
exec "$@"
