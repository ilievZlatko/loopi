# OpenTripPlanner with Varna's routing graph built in, for Railway (or any
# Docker host). Build from the repository root:
#   docker build -f deploy/otp/Dockerfile -t loopi-otp .
# The build fetches the timetable feed and the streets (scripts/fetch-data.sh)
# and builds the graph, so a rebuild picks up a newer feed. To build from the
# files already in data/otp instead of downloading them:
#   docker build -f deploy/otp/Dockerfile --build-context otpdata=data/otp -t loopi-otp .
#
# The feed's licence is not confirmed yet (project-scope.md, section 10):
# keep this service private. OpenStreetMap data is © OpenStreetMap
# contributors, ODbL.
ARG OTP_IMAGE=opentripplanner/opentripplanner:2.10.0

# 1. Fetch Varna's feed and cut Bulgaria's streets to the area it covers.
FROM debian:trixie-slim AS fetch
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates curl unzip python3 osmium-tool \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /src
COPY scripts/fetch-data.sh scripts/feed-info.sh scripts/
# A newer feed changes this layer, so a rebuild fetches again instead of
# reusing a cached graph; fetch-data.sh then keeps this copy (curl -z).
ADD https://files.mobilitydatabase.org/mdb-3606/latest.zip data/otp/varna.gtfs.zip
RUN scripts/fetch-data.sh

# The inputs alone, so `--build-context otpdata=data/otp` can stand in for them.
FROM scratch AS otpdata
COPY --from=fetch /src/data/otp/varna.gtfs.zip /src/data/otp/varna.osm.pbf /

# 2. Build the graph.
FROM ${OTP_IMAGE} AS graph
COPY --from=otpdata /varna.gtfs.zip /varna.osm.pbf /var/opentripplanner/
RUN echo '{}' > /var/opentripplanner/build-config.json \
  && JAVA_OPTS=-Xmx2G /docker-entrypoint.sh --build --save \
  && rm /var/opentripplanner/varna.osm.pbf

# 3. Serve it. The graph only loads in the same OpenTripPlanner version.
FROM ${OTP_IMAGE}
COPY --from=graph /var/opentripplanner/ /var/opentripplanner/
ENV JAVA_OPTS=-Xmx1G
EXPOSE 8080
CMD ["--load", "--serve"]
