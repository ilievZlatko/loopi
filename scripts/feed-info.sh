#!/usr/bin/env bash
# Prints the dates a GTFS feed covers, and a warning when it ends within two
# weeks or has ended. Used by `pnpm feed`, `pnpm data` and `pnpm dev`.
#   scripts/feed-info.sh [feed.zip]       (default data/otp/varna.gtfs.zip)
#   --quiet  print only the warning, if there is one
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/.." && pwd)
QUIET=0
[ "${1:-}" = --quiet ] && { QUIET=1; shift; }
FEED=${1:-$ROOT/data/otp/varna.gtfs.zip}
[ -f "$FEED" ] || exit 0

FEED="$FEED" QUIET="$QUIET" python3 - <<'PY'
import csv, io, os, zipfile
from datetime import date, datetime, timedelta

def rows(z, name):
    try:
        return list(csv.DictReader(io.TextIOWrapper(z.open(name), 'utf-8-sig')))
    except KeyError:
        return []

z = zipfile.ZipFile(os.environ['FEED'])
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
    raise SystemExit(0)

parse = lambda s: datetime.strptime(s, '%Y%m%d').date()
first, last = parse(min(starts)), parse(max(ends))
fmt = lambda d: f'{d.day} {d:%b %Y}'
left = (last - date.today()).days + 1  # the last day still has service
if os.environ['QUIET'] != '1':
    version = info[0].get('feed_version', '') if info else ''
    print(f"Timetable: {fmt(first)} to {fmt(last)}" + (f" (version {version})" if version else ''))
if left <= 0:
    print(f"The timetable ended on {fmt(last)}: times are estimated. Run `pnpm feed` to look for a newer one.")
elif left <= 14:
    print(f"The timetable ends on {fmt(last)}, in {left} {'day' if left == 1 else 'days'}. Run `pnpm feed` to look for a newer one.")
PY
