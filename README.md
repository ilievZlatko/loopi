<p align="center">
  <img src="docs/screenshots/hero.jpg" alt="Loopi: the app icon and the sign in, plan map, tickets and active ticket screens" width="100%">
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

> Loopi is in development. Until launch, fares are placeholders, payments use test mode and tickets are not valid on vehicles. Loopi is not affiliated with any transport operator.

## What Loopi is for

- **Plan a journey** on a map of Varna: from where you are to where you're going, by bus.
- **Buy tickets** on your phone and show them on board, even offline.
- **Check the schedule** for your stop and line.
- **Your account** with email and password, Apple or Google, or carry on as a guest.
- **English and Bulgarian**, light and dark, with support for screen readers and reduced motion.

See [Status](#status) for what's built so far.

## Screenshots

<p align="center">
  <img src="docs/screenshots/app-iphone.jpg" width="100%" alt="Loopi on iPhone: the sign in screen, route options from your location with the best route, and the ticket shop">
</p>

### On the iPhone Duo

Open, Loopi uses both halves: the list on the left, the map or details on the right, nothing on the fold, and the tabs in a rail under your right thumb.

<p align="center">
  <a href="docs/screenshots/app-duo-walkthrough.mp4"><img src="docs/screenshots/app-duo-walkthrough.jpg" width="100%" alt="Play the 39-second walkthrough: planning a trip to School, showing the active ticket across the fold, the schedule in two panes and the ticket shop"></a>
  <br><sub>Watch it in 39 seconds: plan a trip, show your ticket, check a line, buy another ticket.</sub>
</p>

<p align="center">
  <img src="docs/screenshots/app-duo.jpg" width="100%" alt="Loopi on the open iPhone Duo: the map across both halves, and the schedule with every line on the left and a line's stops on the right">
</p>

<p align="center">
  <img src="docs/screenshots/app-duo-ticket.jpg" width="100%" alt="Loopi on the open iPhone Duo: the active ticket across the fold, the QR code on the left and the time left on the right">
</p>

## Status

| Area | State |
| --- | --- |
| Accounts: sign in, create account, password reset by email code, guest mode | Done |
| Plan map: your location, the map of Varna in light and dark | Done |
| Journey search: place search, route options with the Best route, route details | Done |
| Tickets: shop, checkout with test payments, My tickets, activation | Done |
| Offline ticket QR that changes every 30 seconds, the active ticket pill | Done |
| Sharing tickets with friends by code or link, and claiming them | Done |
| Schedule: lines, a line's stops by day, a stop's timetable | Done |
| Live trip: the trip bar, next stop, get-off alerts, background location | Done |
| Settings, profile with a photo, saved places | Done |
| iPhone Duo: two panes open, the tab rail open and closed | In progress |
| Live Activities, Apple Watch | Planned |

The full plan is in [implementation-plan.md](implementation-plan.md).

## Stack

| Part | Built with |
| --- | --- |
| App | Expo (React Native), Expo Router, NativeWind, MapLibre with OpenFreeMap tiles, i18next |
| API | NestJS modular monolith, Drizzle ORM, PostgreSQL, OpenAPI |
| Journeys | OpenTripPlanner 2 with the Varna GTFS feed and OpenStreetMap |
| Tooling | pnpm workspace, TypeScript 6, Jest, ESLint, Prettier, GitHub Actions |

The app gets its types from the API's OpenAPI document (`packages/api-client`), so the two stay in step. More in [tech-stack.md](tech-stack.md).

While the API runs, its interactive docs are at <http://127.0.0.1:8080/docs> (Swagger UI; the document itself at `/docs/openapi.json`). To call signed-in routes, use `POST /v1/auth/login`, copy `access_token` from the answer and paste it under **Authorize**. `LOOPI_API_DOCS=off` turns the page off.

## Getting started

You need:

- Node 24.13 (`.nvmrc`) and pnpm 11 (`corepack enable`)
- Docker Desktop
- Xcode for iOS; Android Studio and the Android SDK for Android
- `brew install osmium-tool zstd`, for the routing and place search data

Once, on a fresh checkout. It creates `.env`, installs dependencies, starts the services, fetches and builds the routing and place search data, and builds the iOS development app. It asks before each download and before the build, skips what's done already, and can be run again:

```bash
pnpm bootstrap
```

Then day to day, one command starts everything (PostgreSQL, Mailpit, OpenTripPlanner, Photon, the API and the Expo dev server) and opens the app on the iOS simulator:

```bash
pnpm dev:ios
```

`pnpm dev` does the same without opening a simulator (press `i` or `a` in it), and `pnpm dev:android` opens the Android emulator. It starts Docker Desktop if it isn't running. Ctrl-C stops the API and Expo; the containers keep running until `pnpm services:stop`.

After adding a package with native code, build the development app again with `pnpm ios` or `pnpm android`.

The API answers at <http://127.0.0.1:8080/v1/health>. Mailpit catches email (password codes) at <http://127.0.0.1:8025>.

### On your iPhone

The map uses native code, so the app runs as a development build rather than in Expo Go. Set `EXPO_PUBLIC_LOOPI_API_URL=lan` in `.env`: the scripts put in your Mac's current network address each time they start (it changes with the Wi-Fi) and make the API listen on the network. Connect the phone, then:

```bash
pnpm ios --device
```

Phone and Mac must be on the same Wi-Fi.

### A hosted test server

The API, its database and OpenTripPlanner can run on Railway, built from `apps/api/Dockerfile` and `deploy/otp/Dockerfile`, so the app reaches it from anywhere. Steps in [deploy/railway.md](deploy/railway.md).

Release builds of the app then get app changes merged into `main` over the air, through EAS Update, without a reinstall: [deploy/eas-update.md](deploy/eas-update.md).

### Journey search

Journeys and schedules come from OpenTripPlanner running locally. `pnpm bootstrap` sets it up and `pnpm dev` starts it. To do it by hand: fetch Varna's timetable and streets (needs `brew install osmium-tool`), build the graph once, then run it:

```bash
pnpm data
```

```bash
pnpm routing:build
```

```bash
pnpm routing
```

Its GraphQL endpoint is at <http://127.0.0.1:8180/otp/gtfs/v1>. The data goes in `data/`, which is never committed.

Varna's timetable feed covers a few months at a time. When it runs out, journey and schedule times are marked estimated, and `pnpm dev` warns from two weeks before. To pick up a newer feed, rebuild the graph and restart OpenTripPlanner:

```bash
pnpm feed
```

### Place search

Place search goes through the API to our own [Photon](https://github.com/komoot/photon), with Bulgaria's places. `pnpm bootstrap` sets it up and `pnpm dev` starts it, and points the API at it unless `.env` sets `LOOPI_PHOTON_URL`. To do it by hand: fetch Photon and the data (about 150 MB, needs `brew install zstd`), build the index once (about a minute), then run it:

```bash
pnpm geocoder:data
```

```bash
pnpm geocoder:build
```

```bash
pnpm geocoder
```

It answers at <http://127.0.0.1:2322>. Run `pnpm geocoder:data` and `pnpm geocoder:build` again for fresher places (the dump is updated weekly). The public server, `https://photon.komoot.io`, also works, but it's fair use only and sometimes doesn't answer.

## Commands

| Command | Does |
| --- | --- |
| `pnpm bootstrap` | One-time setup: `.env`, dependencies, services, routing and place search data, the iOS development app |
| `pnpm dev:ios` | Everything (services, OpenTripPlanner, Photon, the API, Expo) and the app on the iOS simulator |
| `pnpm dev` | The same without opening a simulator; `pnpm dev:android` for the emulator |
| `pnpm test` | API and app tests |
| `pnpm check` | ESLint, typecheck and Prettier |
| `pnpm generate` | Rewrite `openapi.json` and the app's API types after changing a controller or DTO |
| `pnpm migration --name …` | Write a migration after changing the database schema |
| `pnpm db:reset` | Start with an empty local database |

## Layout

```
apps/mobile/          Expo app: routes in src/app/, features in src/features/
apps/api/             NestJS API, Drizzle migrations, openapi.json
packages/api-client/  The app's typed API client, generated from openapi.json
deploy/               Docker Compose for development; railway.md and otp/ for a hosted test server, eas-update.md for app updates
docs/                 Guides and screenshots
```

## Documents

- [Project scope](project-scope.md)
- [Implementation plan](implementation-plan.md)
- [Tech stack](tech-stack.md)
- [Turning on Google and Apple sign-in](docs/sign-in-providers.md)

## Credits

Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors. Map tiles by [OpenFreeMap](https://openfreemap.org). Fonts: [Inter](https://fonts.google.com/specimen/Inter) and, for the wordmark, [Nunito](https://fonts.google.com/specimen/Nunito). Icons: [Phosphor](https://phosphoricons.com).
