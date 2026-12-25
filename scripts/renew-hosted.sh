#!/usr/bin/env bash
# Builds the hosted OpenTripPlanner again, so that it has today's timetables, and
# waits for the result. The build fetches the feeds (deploy/otp/Dockerfile). When
# it fails, the version that runs stays as it is. GitHub runs this every night
# (.github/workflows/timetables.yml).
#
#   RAILWAY_TOKEN     a project token of the Railway project (deploy/railway.md)
#   RAILWAY_SERVICE   the service's name, "otp" when not set
#   COMMIT_SHA        the commit to build; the one that runs now when not set
set -euo pipefail

: "${RAILWAY_TOKEN:?Set RAILWAY_TOKEN to a project token (deploy/railway.md)}"
API=${RAILWAY_API:-https://backboard.railway.com/graphql/v2}
SERVICE=${RAILWAY_SERVICE:-otp}
EVERY=${POLL_SECONDS:-15}
LIMIT=${WAIT_SECONDS:-2400}
RETRIES=3

# Sends a question with its variables as key=value, and prints the part of the
# answer jq picks. The token goes in through a file, not the command line, where
# other programs could read it.
ask() { # query jq-filter [key=value …]
  local query=$1 filter=$2 body answer pair
  shift 2
  body=$(jq -n --arg query "$query" '{query: $query, variables: {}}')
  for pair in "$@"; do
    body=$(jq --arg k "${pair%%=*}" --arg v "${pair#*=}" '.variables[$k] = $v' <<<"$body")
  done
  answer=$(curl -sS --max-time 30 --retry "$RETRIES" -H @<(printf 'Project-Access-Token: %s\n' "$RAILWAY_TOKEN") \
    -H 'Content-Type: application/json' --data-binary @<(printf '%s' "$body") "$API") || return 1
  if ! jq -e '.data and (.errors | not)' >/dev/null 2>&1 <<<"$answer"; then
    echo "Railway refused: $(jq -r '[.errors[]?.message] | join("; ")' 2>/dev/null <<<"$answer" || echo "no readable answer")" >&2
    return 1
  fi
  jq -r "$filter" <<<"$answer"
}

read -r project environment < <(
  ask '{ projectToken { projectId environmentId } }' '.data.projectToken | "\(.projectId) \(.environmentId)"'
) || { echo "Couldn't use the Railway token." >&2; exit 1; }

service=$(ask 'query($id: String!) { project(id: $id) { services { edges { node { id name } } } } }' \
  ".data.project.services.edges[].node | select(.name == \"$SERVICE\") | .id" id="$project")
[ -n "$service" ] || { echo "The Railway project has no service called $SERVICE." >&2; exit 1; }

# Asked only once: a second try could start a second build.
RETRIES=0
if [ -n "${COMMIT_SHA:-}" ]; then
  build=$(ask 'mutation($s: String!, $e: String!, $c: String) { serviceInstanceDeployV2(serviceId: $s, environmentId: $e, commitSha: $c) }' \
    .data.serviceInstanceDeployV2 s="$service" e="$environment" c="$COMMIT_SHA")
else
  build=$(ask 'mutation($s: String!, $e: String!) { serviceInstanceDeployV2(serviceId: $s, environmentId: $e) }' \
    .data.serviceInstanceDeployV2 s="$service" e="$environment")
fi
RETRIES=3
echo "Railway builds $SERVICE with the newest timetables."

last=''
for ((waited = 0; waited <= LIMIT; waited += EVERY)); do
  # One question without an answer doesn't matter: the next one may have it.
  status=$(ask 'query($id: String!) { deployment(id: $id) { status } }' .data.deployment.status id="$build") || status=$last
  if [ "$status" != "$last" ]; then echo "$status"; last=$status; fi
  case $status in
    SUCCESS | SLEEPING)
      echo "The new timetables are in use."
      exit 0 ;;
    FAILED | CRASHED | SKIPPED | REMOVED | REMOVING | NEEDS_APPROVAL)
      echo "The build ended with $status. The version that ran before stays; its log is in Railway, under $SERVICE → Deployments." >&2
      exit 1 ;;
  esac
  sleep "$EVERY"
done
echo "The build isn't ready after $((LIMIT / 60)) minutes. Look at it in Railway, under $SERVICE → Deployments." >&2
exit 1
