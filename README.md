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

From the designs in Figma, light mode.

| Sign in | Create account | Plan | Route options |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/signin.png" width="200" alt="Sign in"> | <img src="docs/screenshots/create-account.png" width="200" alt="Create account"> | <img src="docs/screenshots/plan.png" width="200" alt="Plan map with stops and the active ticket"> | <img src="docs/screenshots/route-options.png" width="200" alt="Route options"> |

| Route details | Live trip | Schedule | Line schedule |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/route-details.png" width="200" alt="Route details with the best ticket"> | <img src="docs/screenshots/live-trip.png" width="200" alt="Live trip with the next stop"> | <img src="docs/screenshots/schedule.png" width="200" alt="Schedule"> | <img src="docs/screenshots/line-schedule.png" width="200" alt="A line's schedule with its stops"> |

| Buy tickets | My tickets | Active ticket | Share with friends |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/tickets-buy.png" width="200" alt="Buy tickets"> | <img src="docs/screenshots/my-tickets.png" width="200" alt="My tickets"> | <img src="docs/screenshots/active-ticket.png" width="200" alt="Active ticket with its QR code"> | <img src="docs/screenshots/share.png" width="200" alt="Share tickets with friends"> |

### iPhone Duo

Loopi uses both halves of the foldable iPhone Duo. Open, the list stays on the left and the map or details open on the right, with nothing to tap on the fold; the tabs sit in a rail low on the right edge, under the thumb, and stay there when the Duo is closed. These are from the app in the iOS Simulator, dark mode.

<p align="center">
  <img src="docs/screenshots/duo-schedule.jpg" width="100%" alt="iPhone Duo open: the lines on the left, a line's stops on the right, and the tab rail on the right edge">
</p>

<p align="center">
  <img src="docs/screenshots/duo-active-ticket.jpg" width="100%" alt="iPhone Duo open: the active ticket across the fold, the QR code on the left and its details on the right">
</p>

<p align="center">
  <img src="docs/screenshots/duo-closed-tickets.jpg" width="320" alt="iPhone Duo closed: the ticket shop with the tab rail in the same place">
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

## Getting started

You need:

- Node 24.13 (`.nvmrc`) and pnpm 11 (`corepack enable`)
- Docker
- Xcode for iOS; Android Studio and the Android SDK for Android

```bash
cp .env.example .env
```

```bash
pnpm install
```

```bash
pnpm services
```

The first time, and after adding a package with native code, build the development app on a simulator or emulator:

```bash
pnpm ios
```

```bash
pnpm android
```

Then day to day, the API and the Expo dev server together:

```bash
pnpm dev
```

The API answers at <http://127.0.0.1:8080/v1/health>. Mailpit catches email (password codes) at <http://127.0.0.1:8025>.

### On your iPhone

The map uses native code, so the app runs as a development build rather than in Expo Go. Put your Mac's network address in `.env` as `EXPO_PUBLIC_LOOPI_API_URL=http://<address>:8080` and set `LOOPI_HTTP_ADDR=0.0.0.0:8080`, connect the phone, then:

```bash
pnpm ios --device
```

Phone and Mac must be on the same Wi-Fi.

### Journey search

Journeys come from OpenTripPlanner running locally. Fetch Varna's timetable and streets (needs `brew install osmium-tool`), build the graph once, then run it:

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

### Place search

Place search goes through the API to our own [Photon](https://github.com/komoot/photon), with Bulgaria's places. Fetch Photon and the data (about 150 MB, needs `brew install zstd`), build the index once (about a minute), then run it:

```bash
pnpm geocoder:data
```

```bash
pnpm geocoder:build
```

```bash
pnpm geocoder
```

It answers at <http://127.0.0.1:2322>; set `LOOPI_PHOTON_URL=http://127.0.0.1:2322` in `.env` and restart the API. Run `pnpm geocoder:data` and `pnpm geocoder:build` again for fresher places (the dump is updated weekly). The public server, `https://photon.komoot.io`, also works, but it's fair use only and sometimes doesn't answer.

## Commands

| Command | Does |
| --- | --- |
| `pnpm dev` | Services, the API and the Expo dev server |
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
deploy/               Docker Compose: PostgreSQL, Mailpit, OpenTripPlanner
docs/                 Guides and screenshots
```

## Documents

- [Project scope](project-scope.md)
- [Implementation plan](implementation-plan.md)
- [Tech stack](tech-stack.md)
- [Turning on Google and Apple sign-in](docs/sign-in-providers.md)

## Credits

Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors. Map tiles by [OpenFreeMap](https://openfreemap.org). Fonts: [Inter](https://fonts.google.com/specimen/Inter) and, for the wordmark, [Nunito](https://fonts.google.com/specimen/Nunito). Icons: [Phosphor](https://phosphoricons.com).
