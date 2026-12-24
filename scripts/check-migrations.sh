#!/usr/bin/env bash
# Fails when apps/api/src/database/schema.ts has a change without a migration.
# Works on a copy, so it never leaves files behind.
set -euo pipefail
cd "$(dirname "$0")/../apps/api"

pnpm exec drizzle-kit check

copy=$(mktemp -d "$PWD/.migrations-check.XXXXXX")
trap 'rm -rf "$copy"' EXIT
cp -R drizzle/. "$copy"
result=$(pnpm exec drizzle-kit generate --name check --dialect postgresql \
  --schema ./src/database/schema.ts --out "./$(basename "$copy")")
if ! grep -q 'No schema changes' <<<"$result"; then
  echo "$result"
  echo "The schema has a change without a migration. Run 'make migration name=…' and commit."
  exit 1
fi
