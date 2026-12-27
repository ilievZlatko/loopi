<h1 align="center">Loopi</h1>

<p align="center">
  <strong>Hop on. Loop in.</strong><br>
  Live public transport for Sofia, Plovdiv, Varna and Burgas.
</p>

<p align="center">
  <a href="https://github.com/ilievZlatko/loopi/actions"><img src="https://github.com/ilievZlatko/loopi/actions/workflows/api.yml/badge.svg" alt="API checks"></a>
</p>

<p align="center">
  <img src="docs/designs.jpg" width="100%" alt="Four designed iPhone screens: what leaves nearby, the best routes, a live trip on the night map, and Get off next">
</p>

> **In development.** The pictures are designs. This repository holds the API, the website and the start of the native iPhone app; the Apple Watch, Android and Wear OS come later. Loopi is not affiliated with any transport operator.

## What it will do

- **Nearby:** what leaves around you, now. Every time says whether it is live, estimated or from the timetable.
- **Get there:** the best way from A to B by public transport.
- **Ride along:** the next stop and when to get off, in the app, the Dynamic Island, on the Lock Screen and on the Apple Watch.
- **For everyone:** Bulgarian, English, Ukrainian and German, light and dark, large text, screen readers, colour-blind safe.

What works today is the API, in all four cities: routes, lines, stops, departures, place search and accounts, for metro, trams, trolleybuses and buses. Sofia's buses, trams and trolleybuses are live, with their positions, delays and alerts; everything else goes by the timetable. The iPhone app plans a trip from door to door, by address, stop or a pin on the map, for now or later, with every step on the map. It shows what leaves nearby, the map with live buses gliding on it, every line with its stops, any day's timetable, and the city's notices about changes. Start a trip, or catch one bus, and it goes along with you: what to do next and when to get off, in the app, in the Dynamic Island and on the Lock Screen, also with the phone locked. Your saved stops, lines, places and trips open without a connection; with an account (optional) your stops, lines and places are the same on every phone. The website has its landing, support and privacy pages in four languages, and is online as a preview.

## How it works

```mermaid
flowchart LR
  apps["iPhone · Apple Watch<br>later Android · Wear OS"] -->|REST, clients made from OpenAPI| api["NestJS API"]
  apps -->|map tiles| tiles["OpenFreeMap"]
  api --> db[("PostgreSQL<br>+ PostGIS")]
  api -->|positions, delays, alerts| live["Sofia's live feeds"]
  api -->|routes, timetables| otp["OpenTripPlanner<br>GTFS + OSM"]
  otp -->|delays| api
  api -->|place search| photon["Photon"]
  api -->|password codes| mail["SMTP<br>Mailpit locally"]
```

The API is a modular monolith: each module owns its own tables. More in [tech-stack.md](tech-stack.md).

## Run it on your machine

You need macOS or Linux with:

- **Node 24.13** (see `.nvmrc`) and **pnpm 11**: `corepack enable`
- **Docker Desktop**
- `brew install osmium-tool zstd`, to cut the map and unpack the place data

```bash
git clone https://github.com/ilievZlatko/loopi.git && cd loopi
```

```bash
make bootstrap
```

```bash
make dev
```

`make bootstrap` runs once. It creates `.env`, installs dependencies, starts Docker, and downloads and builds the timetable, street and place data. It asks before each download and is safe to run again.

`make dev` starts everything. Ctrl-C stops the API; `make stop` stops the containers.

| What | Where |
| --- | --- |
| API health | <http://127.0.0.1:8080/v1/health> |
| API docs (Swagger UI) | <http://127.0.0.1:8080/docs> |
| Emails (password codes) | <http://127.0.0.1:8025> |
| OpenTripPlanner | <http://127.0.0.1:8180> |

To try signed-in routes in the API docs, call `POST /v1/auth/register`, copy `access_token` and paste it under **Authorize**.

Each city's timetable ends on its own day, and `make dev` warns two weeks before. `make feed` looks for newer ones. The hosted version renews them every night ([hosting guide](deploy/railway.md)).

**The iPhone app** needs a Mac with Xcode 27. `make ios` opens it; run the `Loopi` scheme in a simulator while `make dev` runs. For a real iPhone, copy `apps/ios/Config/Local.example.xcconfig` to `Local.xcconfig` and fill in your team.

## Commands

| Command | Does |
| --- | --- |
| `make` | List every command |
| `make site` | Only the website, at <http://localhost:3000> |
| `make ios` | Open the iPhone app in Xcode |
| `make test` | Tests (the database ones need `make services`) |
| `make check` | Linters, types, formatting, and that generated files are up to date |
| `make generate` | Rewrite `contracts/openapi.json` and the Swift client after changing the API; the Swift design files after changing `design/` |
| `make migration name=…` | Write a migration after changing the database schema |
| `make db-reset` | Start with an empty local database |

Tests and checks run through [moon](https://moonrepo.dev), which skips what hasn't changed. It comes with the dependencies.

## Layout

```
apps/api/     NestJS API and its Drizzle migrations
apps/site/    Next.js website: landing, support and privacy pages
apps/ios/     Xcode project and the shared Swift package LoopiKit
contracts/    openapi.json and test cases shared by every platform
design/       Design tokens, icons, the map style and the app icon
deploy/       Docker Compose, the OpenTripPlanner image, hosting
docs/         Guides
```

The first version of Loopi, an Expo app that sold tickets, is kept as the git tag `expo-app-final`.

## Documents

[Project scope](project-scope.md) · [Implementation plan](implementation-plan.md) · [Tech stack](tech-stack.md) · [Hosting](deploy/railway.md) · [Google and Apple sign-in](docs/sign-in-providers.md)

## Credits

Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors. Map tiles by [OpenFreeMap](https://openfreemap.org). Timetables: the public GTFS feeds of Sofia, Plovdiv, Varna and Burgas. Fonts: [Manrope](https://fonts.google.com/specimen/Manrope), and [Nunito](https://fonts.google.com/specimen/Nunito) for the wordmark. Icons: [Phosphor](https://phosphoricons.com).
