#!/usr/bin/env bash
# Starts PostgreSQL and Mailpit, then the NestJS API (restarts on change) and
# the Expo dev server. In the Expo terminal: i opens the iOS simulator, a the
# Android emulator, r reloads the app, q or Ctrl-C stops everything.
#
# The first time, build the app on each platform with `make ios` and
# `make android`; after that the dev server is enough.
#
# Settings (environment variables, or .env):
#   LOOPI_HTTP_ADDR             API address (default 127.0.0.1:8080)
#   EXPO_PUBLIC_LOOPI_API_URL   the API as the app sees it (default: this Mac;
#                               10.0.2.2 on the Android emulator)
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/.." && pwd)
if [ -f "$ROOT/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  . "$ROOT/.env"
  set +a
fi
export LOOPI_HTTP_ADDR=${LOOPI_HTTP_ADDR:-127.0.0.1:8080}

if [ -t 1 ]; then C_API=$'\033[36m' RESET=$'\033[0m'; else C_API='' RESET=''; fi

make -C "$ROOT" --no-print-directory up

API_PID=
cleanup() {
  trap - EXIT INT TERM HUP
  if [ -n "$API_PID" ]; then
    pkill -TERM -P "$API_PID" 2>/dev/null || true
    kill -TERM "$API_PID" 2>/dev/null || true
    wait "$API_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM HUP

# The API's output, tagged, in the background.
(cd "$ROOT/apps/api" && pnpm exec nest start --watch 2>&1 | awk -v p="${C_API}[api]${RESET} " '{ print p $0; fflush() }') &
API_PID=$!

# Expo in the foreground, so its keys work.
cd "$ROOT/apps/mobile"
pnpm exec expo start --dev-client
