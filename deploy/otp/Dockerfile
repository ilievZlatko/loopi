# OpenTripPlanner with the four cities' routing graph built in, for Railway (or any
# Docker host). Build from the repository root:
#   docker build -f deploy/otp/Dockerfile -t loopi-otp .
# The build fetches the timetable feeds and the streets (scripts/fetch-data.sh)
# and builds the graph, so a rebuild picks up newer feeds. To build from the
# files already in data/otp instead of downloading them:
#   docker build -f deploy/otp/Dockerfile --build-context otpdata=data/otp -t loopi-otp .
#
# The feeds' licences are not confirmed yet (project-scope.md, section 2):
# keep this service private. OpenStreetMap data is © OpenStreetMap
# contributors, ODbL.
ARG OTP_IMAGE=opentripplanner/opentripplanner:2.10.0

# 1. Fetch the feeds and cut Bulgaria's streets to the areas they cover.
FROM debian:trixie-slim AS fetch
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates curl unzip python3 osmium-tool \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /src
COPY scripts/feeds.sh scripts/fetch-data.sh scripts/feed-info.sh scripts/
COPY deploy/otp/build-config.json deploy/otp/
# A newer feed changes one of these layers, so a rebuild fetches again instead
# of reusing a cached graph. The addresses are those in scripts/feeds.sh.
ADD https://gtfs.sofiatraffic.bg/api/v1/static data/otp/sofia.gtfs.zip
ADD https://files.mobilitydatabase.org/mdb-3607/latest.zip data/otp/plovdiv.gtfs.zip
ADD https://files.mobilitydatabase.org/mdb-3606/latest.zip data/otp/varna.gtfs.zip
ADD https://files.mobilitydatabase.org/mdb-3613/latest.zip data/otp/burgas.gtfs.zip
RUN scripts/fetch-data.sh

# The inputs alone, so `--build-context otpdata=data/otp` can stand in for them.
FROM scratch AS otpdata
COPY --from=fetch /src/data/otp/ /

# 2. Build the graph.
FROM ${OTP_IMAGE} AS graph
COPY --from=otpdata /*.gtfs.zip /*.osm.pbf /var/opentripplanner/
COPY deploy/otp/build-config.json /var/opentripplanner/
RUN JAVA_OPTS=-Xmx2G /docker-entrypoint.sh --build --save \
  && rm /var/opentripplanner/*.osm.pbf /var/opentripplanner/*.gtfs.zip

# 3. Serve it. The graph only loads in the same OpenTripPlanner version.
FROM ${OTP_IMAGE}
COPY --from=graph /var/opentripplanner/ /var/opentripplanner/
COPY deploy/otp/router-config.json /var/opentripplanner/
ENV JAVA_OPTS=-Xmx1G
# Where it reads the live delays: the API, over the private network, with the
# API's own LOOPI_FEED_TOKEN. OpenTripPlanner doesn't start when a variable in
# router-config.json is missing. With these it plans by the timetable.
ENV LOOPI_API_URL=http://127.0.0.1:9
ENV LOOPI_FEED_TOKEN=
EXPOSE 8080
CMD ["--load", "--serve"]
