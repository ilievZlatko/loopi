#!/usr/bin/env bash
# Build the iPhone app for the simulator, to see that it compiles. No signing.
# The whole output is in apps/ios/DerivedData/build.log.
set -euo pipefail
cd "$(dirname "$0")/../apps/ios"

mkdir -p DerivedData
log=DerivedData/build.log
if ! xcodebuild build -project Loopi.xcodeproj -scheme Loopi -configuration Debug \
  -destination 'generic/platform=iOS Simulator' -derivedDataPath DerivedData >"$log" 2>&1; then
  grep -E '(^|: )error: ' "$log" | sort -u >&2 || tail -40 "$log" >&2
  exit 1
fi
grep -E '(^|: )warning: ' "$log" | sort -u || true
