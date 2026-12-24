#!/usr/bin/env bash
# Prints the dates each city's GTFS feed covers, and a warning when one ends
# within two weeks or has ended. Used by `make feed`, `make data` and `make dev`.
#   scripts/feed-info.sh [feed.zip …]     (default: every city in data/otp)
#   --quiet  print only the warnings, if there are any
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/.." && pwd)
QUIET=0
[ "${1:-}" = --quiet ] && { QUIET=1; shift; }
# shellcheck source=scripts/feeds.sh
. "$ROOT/scripts/feeds.sh"
if [ $# -eq 0 ]; then
  for city in "${CITIES[@]}"; do set -- "$@" "$ROOT/data/otp/$city.gtfs.zip"; done
fi

QUIET="$QUIET" python3 - "$@" <<'PY'
import csv, io, os, sys, zipfile
from datetime import date, datetime

def rows(z, name):
    try:
        return list(csv.DictReader(io.TextIOWrapper(z.open(name), 'utf-8-sig')))
    except KeyError:
        return []

parse = lambda s: datetime.strptime(s, '%Y%m%d').date()
fmt = lambda d: f'{d.day} {d:%b %Y}'

def show(path):
    name = os.path.basename(path).split('.')[0].capitalize()
    z = zipfile.ZipFile(path)
    info = rows(z, 'feed_info.txt')
    starts, ends = [], []
    if info and info[0].get('feed_start_date') and info[0].get('feed_end_date'):
        starts, ends = [info[0]['feed_start_date']], [info[0]['feed_end_date']]
    else:
        for r in rows(z, 'calendar.txt'):
            starts.append(r['start_date']); ends.append(r['end_date'])
        for r in rows(z, 'calendar_dates.txt'):
            if r.get('exception_type') == '1':
                starts.append(r['date']); ends.append(r['date'])
    if not ends:
        return
    first, last = parse(min(starts)), parse(max(ends))
    left = (last - date.today()).days + 1  # the last day still has service
    if os.environ['QUIET'] != '1':
        version = info[0].get('feed_version', '') if info else ''
        print(f"{name}: {fmt(first)} to {fmt(last)}" + (f" (version {version})" if version else ''))
    if left <= 0:
        print(f"{name}'s timetable ended on {fmt(last)}: its times are estimated. Run `make feed` to look for a newer one.")
    elif left <= 14:
        print(f"{name}'s timetable ends on {fmt(last)}, in {left} {'day' if left == 1 else 'days'}. Run `make feed` to look for a newer one.")

for path in sys.argv[1:]:
    if os.path.exists(path):
        show(path)
PY
