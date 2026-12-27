#!/usr/bin/env bash
# Format the Swift code with the formatter that comes with Xcode.
# With --check: change nothing, and fail when something isn't formatted.
set -euo pipefail
cd "$(dirname "$0")/../apps/ios"

files=()
while IFS= read -r file; do files+=("$file"); done < <(
  find Loopi LoopiWidgets Shared Packages Tools -name '*.swift' -not -path '*/.build/*' -not -path '*/Generated/*'
)

if [[ ${1:-} == --check ]]; then
  xcrun swift-format lint --strict --parallel "${files[@]}"
else
  xcrun swift-format format --in-place --parallel "${files[@]}"
fi
