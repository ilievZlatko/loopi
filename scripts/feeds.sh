# shellcheck shell=bash
# The cities' timetable feeds, for the other scripts to source. The API has the
# same city ids in apps/api/src/cities/cities.ts; OpenTripPlanner in
# deploy/otp/build-config.json, where they become the start of every stop and
# line id (`varna:1000`).
#
# None of the licences is confirmed for a released app yet: fine for local
# development, but see project-scope.md, section 2.
CITIES=(sofia plovdiv varna burgas)

feed_url() { # city
  case $1 in
    # Made again every night, and always sent whole (about 22 MB).
    sofia) echo https://gtfs.sofiatraffic.bg/api/v1/static ;;
    # Copies of the feeds on Bulgaria's national access point, kept by the
    # Mobility Database. Sent only when there is a newer one.
    plovdiv) echo https://files.mobilitydatabase.org/mdb-3607/latest.zip ;;
    varna) echo https://files.mobilitydatabase.org/mdb-3606/latest.zip ;;
    burgas) echo https://files.mobilitydatabase.org/mdb-3613/latest.zip ;;
    *) echo "Unknown city: $1" >&2; return 1 ;;
  esac
}

# Downloads a city's feed into a folder when the source has another one, and
# keeps the current file when the download isn't a readable feed.
# Prints "new" or "same" on the last line.
fetch_feed() { # city folder
  local file="$2/$1.gtfs.zip" tmp="$2/$1.gtfs.zip.download" result=same
  rm -f "$tmp"
  if ! curl -fsSL --retry 3 --remote-time -z "$file" -o "$tmp" "$(feed_url "$1")"; then
    rm -f "$tmp"
    echo "Couldn't download $1's timetable." >&2
    return 1
  fi
  # No file: the source has nothing newer.
  if [ -f "$tmp" ]; then
    if ! unzip -l "$tmp" stops.txt stop_times.txt trips.txt routes.txt >/dev/null 2>&1; then
      rm -f "$tmp"
      echo "$1's download isn't a complete GTFS feed." >&2
      return 1
    fi
    cmp -s "$tmp" "$file" || result=new
    mv "$tmp" "$file"
  fi
  echo "$result"
}
