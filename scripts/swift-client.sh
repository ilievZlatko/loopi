#!/usr/bin/env bash
# Write the Swift API client from contracts/openapi.json, with Apple's generator.
# With --check: change nothing, and fail when the committed client is out of step.
set -euo pipefail
cd "$(dirname "$0")/.."

ios=apps/ios
committed=$ios/Packages/LoopiKit/Sources/LoopiAPI/Generated

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

generate() {
  # Fixed lists of values become plain text. The generated code refuses a whole
  # answer over one value it doesn't know, so a fifth city or a new kind of
  # vehicle would break every app already installed. LoopiCore's models decide.
  jq 'walk(if type == "object" and .type == "string" then del(.enum) else . end)' \
    contracts/openapi.json >"$work/openapi.json"
  swift run --quiet --package-path $ios/Tools -c release swift-openapi-generator generate \
    "$work/openapi.json" --config $ios/openapi-generator-config.yaml --output-directory "$1" \
    >"$work/log" 2>&1 || { cat "$work/log" >&2; return 1; }
  if grep -E '(warning|error):' "$work/log" >&2; then return 1; fi
}

if [[ ${1:-} == --check ]]; then
  mkdir "$work/fresh"
  generate "$work/fresh"
  if ! diff -rq "$work/fresh" $committed; then
    echo "The Swift client doesn't match contracts/openapi.json. Run: make generate" >&2
    exit 1
  fi
else
  mkdir -p $committed
  generate $committed
fi
