<p align="center">
  <img src="docs/screenshots/hero.jpg" alt="Loopi: the app icon, the wordmark, the tagline Hop on. Loop in., and three screens: route options in light mode, a line on the map with its buses and the active ticket in dark mode" width="100%">
</p>

<h1 align="center">Loopi</h1>

<p align="center">
  <strong>Hop on. Loop in.</strong><br>
  Bus tickets and journeys for young people in Varna, Bulgaria.
</p>

<p align="center">
  <a href="https://github.com/ilievZlatko/loopi/actions"><img src="https://github.com/ilievZlatko/loopi/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo" alt="Expo SDK 58">
  <img src="https://img.shields.io/badge/NestJS-API-E0234E?logo=nestjs&logoColor=white" alt="NestJS">
  <img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white" alt="TypeScript 6.0">
  <img src="https://img.shields.io/badge/iOS%20%C2%B7%20Android-E0EF4B" alt="iOS and Android">
</p>

> Loopi is in development. Fares are placeholders, payments run in test mode and tickets aren't valid on vehicles yet. Loopi is not affiliated with any transport operator.

## What it does

- **Plan a trip** from where you are to where you're going, with the best route first and the ticket that covers it.
- **Buy and show tickets**: a QR that works offline, shareable with friends, with a reminder before it runs out.
- **Check the schedule** for any line or stop on any day, and see a line on the map with its buses where the timetable puts them.
- **Ride along**: the next stop, a nudge when to get off, and the next bus or a new route if you miss yours.
- **For everyone**: English, Bulgarian, German and Ukrainian, light and dark, screen readers, reduced motion, colour-blind safe.

<p align="center">
  <img src="docs/screenshots/app-iphone.jpg" width="100%" alt="Loopi in light mode: route options with the best route, a line on the map with its buses, and the ticket shop">
</p>

<p align="center">
  <img src="docs/screenshots/app-iphone-dark.jpg" width="100%" alt="Loopi in dark mode: route options, a line on the night map with its chartreuse buses, and the active ticket with its QR code">
</p>

## How it works

```mermaid
flowchart LR
  app["Expo app<br>iOS · Android"] -->|REST, typed from OpenAPI| api["NestJS API"]
  app -->|map tiles| tiles["OpenFreeMap"]
  api --> db[("PostgreSQL<br>+ PostGIS")]
  api -->|routes, timetables| otp["OpenTripPlanner<br>Varna GTFS + OSM"]
  api -->|place search| photon["Photon"]
  api -->|password codes| mail["SMTP<br>Mailpit locally"]
```

- **The app** talks only to the API and the map tile server. Its API types are generated from the API's OpenAPI document, so a changed endpoint breaks the build, not the rider.
- **The API** is a modular monolith: accounts, tickets and sales, journeys and timetables, each owning its own tables. Interactive docs are at `/docs` while it runs.
- **Journeys and schedules** come from OpenTripPlanner, built from Varna's GTFS timetable and OpenStreetMap. Bus positions on the line map are worked out from that timetable, not live GPS.
- **Tickets** are signed by the API (Ed25519). The app shows a QR that changes every 30 seconds and can be checked without a connection.
- **Payments** go through a fake provider until launch. Money is integer euro cents; times are stored in UTC and shown in Europe/Sofia.

More in [tech-stack.md](tech-stack.md).

## Run it on your machine

You need macOS (or Linux, for Android) with:

- **Node 24.13** (see `.nvmrc`) and **pnpm 11**: `corepack enable`
- **Docker Desktop**, for PostgreSQL and the mail catcher
- **Xcode** for the iOS simulator, or **Android Studio** for the emulator
- `brew install osmium-tool zstd`, to cut the map and timetable data to Varna

Then three steps:

```bash
git clone https://github.com/ilievZlatko/loopi.git && cd loopi
```

```bash
pnpm bootstrap
```

```bash
pnpm dev:ios
```

**`pnpm bootstrap`** runs once. It creates `.env`, installs dependencies, starts Docker, downloads Varna's timetable, the OpenStreetMap extract and Bulgaria's places, builds the routing graph and the search index, and builds the development app. It asks before each download and the build, skips what's done, and is safe to run again.

**`pnpm dev:ios`** starts everything and opens the app on the iOS simulator. Use `pnpm dev:android` for the emulator, or `pnpm dev` and press `i` or `a`. Ctrl-C stops the API and Expo; `pnpm services:stop` stops the containers.

Once it's running:

| What | Where |
| --- | --- |
| API health | <http://127.0.0.1:8080/v1/health> |
| API docs (Swagger UI) | <http://127.0.0.1:8080/docs> |
| Emails (password codes) | <http://127.0.0.1:8025> |
| OpenTripPlanner | <http://127.0.0.1:8180> |

Create an account in the app (or continue as a guest) and buy a ticket with the **test card**; there's also a card that's always declined. No real card data is ever asked for. To try signed-in routes in the API docs, call `POST /v1/auth/login`, copy `access_token` and paste it under **Authorize**.

### On your own phone

The map uses native code, so Loopi runs as a development build, not in Expo Go. Set `EXPO_PUBLIC_LOOPI_API_URL=lan` in `.env`, connect the phone, keep it on the same Wi-Fi as your computer, and run:

```bash
pnpm ios --device
```

### When the timetable runs out

Varna's feed covers a few months at a time, and `pnpm dev` warns two weeks before it ends. `pnpm feed` looks for a newer one and rebuilds the routing graph.

### A hosted test server

The API, its database and OpenTripPlanner also run on Railway, and release builds get app changes from `main` over the air. See [deploy/railway.md](deploy/railway.md) and [deploy/eas-update.md](deploy/eas-update.md).

## Commands

| Command | Does |
| --- | --- |
| `pnpm bootstrap` | One-time setup |
| `pnpm dev:ios` · `pnpm dev:android` · `pnpm dev` | Everything, with the app on a simulator, an emulator, or neither |
| `pnpm test` | API and app tests (database tests need Docker) |
| `pnpm check` | ESLint, typecheck and Prettier |
| `pnpm generate` | Rewrite `openapi.json` and the app's API types after changing a controller or DTO |
| `pnpm migration --name …` | Write a migration after changing the database schema |
| `pnpm feed` | Pick up a newer timetable |
| `pnpm db:reset` | Start with an empty local database |

The rest are in `package.json`.

## Layout

```
apps/mobile/          Expo app: routes in src/app/, features in src/features/
apps/api/             NestJS API, Drizzle migrations, openapi.json
packages/api-client/  The app's typed API client, generated from openapi.json
deploy/               Docker Compose for development; Railway, OpenTripPlanner and EAS Update guides
docs/                 Guides and screenshots
```

## On the iPhone Duo

Open, Loopi uses both halves: lists on the left, the map or details on the right, nothing on the fold.

<p align="center">
  <a href="docs/screenshots/app-duo-walkthrough.mp4"><img src="docs/screenshots/app-duo-walkthrough.jpg" width="100%" alt="Play the 39-second walkthrough on the open iPhone Duo: planning a trip, the active ticket across the fold, the schedule in two panes and the ticket shop"></a>
  <br><sub>Watch it in 39 seconds.</sub>
</p>

## Documents

[Project scope](project-scope.md) · [Implementation plan](implementation-plan.md) · [Tech stack](tech-stack.md) · [Google and Apple sign-in](docs/sign-in-providers.md) · [Offline ticket QR](docs/ticket-qr.md)

## Credits

Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors. Map tiles by [OpenFreeMap](https://openfreemap.org). Timetable: Varna's public GTFS feed. Fonts: [Inter](https://fonts.google.com/specimen/Inter), and [Nunito](https://fonts.google.com/specimen/Nunito) for the wordmark. Icons: [Phosphor](https://phosphoricons.com).
