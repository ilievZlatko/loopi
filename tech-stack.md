# Loopi: Tech Stack

Related documents: [project-scope.md](project-scope.md) · [implementation-plan.md](implementation-plan.md)

**Changed on 24 Dec 2026:** the apps are native, Swift for iPhone and Apple Watch and later Kotlin for Android and Wear OS. The NestJS API stays. The Expo app and everything about tickets and payments were removed the same day; the last version is the git tag `expo-app-final`.

---

## 1. Architecture

```
 iPhone app ── Live Activity, widgets          Android app (later)
     │  └───── Apple Watch app                     └── Wear OS app
     │                                             │
     └───────────── HTTPS / JSON ──────────────────┘
        clients generated from contracts/openapi.json
                          │
              ┌───────────▼────────────┐
              │ NestJS API             │── places ────────▶ Photon
              │ cities · journeys ·    │── plans, times ──▶ OpenTripPlanner
              │ live · places · trips  │── trip updates ──▶ APNs (later FCM)
              └───────────┬────────────┘                         ▲
                          │                 GTFS feeds + OpenStreetMap
              PostgreSQL + PostGIS          Live feeds, one adapter per source
```

| Decision | Choice | Why |
|---|---|---|
| Apple apps | Swift, SwiftUI | The Watch app has to be Swift, and it is a must-have. This way the iPhone app, the Live Activity, widgets and the Watch share one language and one package |
| Android apps | Kotlin, Jetpack Compose | The same reasoning for Wear OS and Android's Live Updates |
| Shared code between iOS and Android | None. Shared contract, design tokens and test cases | Two platforms, one person: a cross-platform core would be a third thing to maintain |
| Backend | Keep the NestJS modular monolith | Journeys, timetables and places are built and tested |
| Routing | OpenTripPlanner, one graph with every city's feed | It plans with live delays when given GTFS-Realtime |
| Apps talk to | Only our API, plus map tiles | A city's source can change with no app update |
| Repository | One repo, each platform with its own native tools | Section 2 |

---

## 2. One repository, three languages

Git doesn't care about languages. Only the pnpm workspace is for JavaScript, so it holds just the API and the website, and the Xcode and Gradle projects sit beside it. Each platform keeps the tools its own developers expect.

```
loopi/
  apps/
    api/                     # NestJS, pnpm
    site/                    # Next.js website, pnpm
    ios/                     # Xcode project
      Loopi/                 # iPhone app
      LoopiWidgets/          # the Live Activity, later widgets
      Shared/                # what the app and LoopiWidgets both compile: texts, the activity's data
      LoopiWatch/            # Watch app
      LoopiWatchWidgets/     # complications, Smart Stack
      Packages/LoopiKit/     # shared Swift package (section 3.1)
    android/                 # Gradle project, from phase 8: app, wear, core
  contracts/
    openapi.json             # generated from the API; every client is generated from it
    fixtures/                # sample answers and recorded trips, tested on every platform
  design/
    tokens.json              # colours, radii, spacing, for Swift and Kotlin
    icons/                   # icons.json: which Phosphor icons; our own as SVG
    map/                     # style.json: the map's drawing, for light, dark and every language
    logo/                    # the app icon
  deploy/                    # Docker Compose, hosting notes, OpenTripPlanner image
  scripts/                   # shell scripts that work for every platform
  data/                      # feeds and streets, git-ignored
  docs/
  .moon/                     # moon's settings: the projects
  moon.yml                   # checks of the whole repository; each app has its own moon.yml
  Makefile                   # one front door
  package.json  pnpm-workspace.yaml   # the API's and the website's workspace
```

**Task runner:** [moon](https://moonrepo.dev) (chosen on 24 Dec 2026). It knows which files each task uses and skips the task when none of them changed, on your Mac and in CI. It runs any command, so Xcode and Gradle keep building their own apps. moon installs no languages here: every task uses the tools already on the machine. Its version is pinned in `package.json`, so it comes with `pnpm install`.

**Front door:** `make` is already on every Mac and Linux machine. Tests, checks and generated files go through moon; the rest calls scripts.

| Command | Calls |
|---|---|
| `make bootstrap` | One-time setup |
| `make dev` | Services and the API |
| `make site` | The website on its own |
| `make ios` | Opens the Xcode project |
| `make generate` | API → OpenAPI document → Swift client (on a Mac); `design/` → Swift colours, sizes, texts and icons (`scripts/swift-design.mjs`). Later also Kotlin |
| `make test`, `make test-api`, `make test-ios` | `moon run :test`, `api:test`, `ios:test` (`swift test` on LoopiKit: seconds, no simulator) |
| `make check` | `moon run :check`: linters, types, formatting, the contract and migrations |

**Rules**

- Generated files are committed, and CI fails if they drift. So Xcode builds with no Node on the machine.
- A change to the API and the apps that use it can go in one pull request.
- The API stays compatible with released apps, because riders update late. Add fields; don't rename or remove them inside `/v1`.
- Each platform has its own version and release tag: `ios/1.0.0`, `api/…`, `android/…`.
- A task lists every file it depends on in its `moon.yml`. A file that isn't listed isn't noticed, and an old result would pass. The iOS and Android tasks list `/contracts/**` and `/design/tokens.json` too.
- Tasks that need a Mac set `options.os: 'macos'`, so the Linux job skips them.
- To run a task anyway: `pnpm moon run api:test --force`.

**CI**

| Job | Runs when these change | Machine |
|---|---|---|
| API, with the contract in step (`api.yml`) | `apps/api`, `contracts`, `design`, `deploy`, `scripts`, moon's settings | Linux |
| Website (`site.yml`) | `apps/site` | Linux |
| Nightly timetable renewal on Railway (`timetables.yml`) | Every night, no code | Linux |
| iOS, with the Swift client in step (`ios.yml`) | Only by hand | macOS with Xcode 27.3 (`xcode-27`) |
| Android (phase 8) | `apps/android`, `contracts`, `design` | Linux |

The iOS job is off for pull requests (the user's choice, 25 Dec 2026): GitHub had no free Mac for it in 15 minutes. So before merging a change to `apps/ios` or the contract, run `make check` and `make test` on the Mac.

The paths decide whether a job starts. Inside a pull request's job, `moon ci` runs only the tasks the change affects; on `main` everything runs.

The repository is public since 24 Dec 2026, so GitHub's standard runners, macOS included, cost nothing. Each job still runs only on its own paths, to keep pull requests quick. No branch rule requires checks before a merge yet, so checking that CI is green is up to us.

---

## 3. iPhone and Apple Watch

| Area | Choice | Note |
|---|---|---|
| Lowest versions | **iOS 18, watchOS 11** | From these, an iPhone's Live Activity also shows in the Watch's Smart Stack |
| Language | Swift 6, strict concurrency | async/await |
| UI | SwiftUI, `@Observable` models | UIKit only where SwiftUI can't |
| API client | [Swift OpenAPI Generator](https://github.com/apple/swift-openapi-generator) with its URLSession transport | Generated code runs on iOS 13+ and watchOS 6+. Generated by command and committed, not by the Xcode plugin. It takes our OpenAPI 3.0 document without a warning (25 Dec 2026). `scripts/swift-client.sh` first turns fixed lists of values into plain text: the generated code refuses a whole answer over one value it doesn't know, so a fifth city would have broken every installed app |
| Map, iPhone | [MapLibre Native](https://github.com/maplibre/maplibre-native) 7 on OpenFreeMap tiles, behind our own `TransitMap` view | Keeps Loopi's own style, which Android can share. Not its [SwiftUI package](https://github.com/maplibre/swiftui-dsl) (25 Dec 2026): it's before 1.0 and brings Apple's macro tools and several test packages for what one small `UIViewRepresentable` does |
| Map, Watch | Apple MapKit | MapLibre's package doesn't cover watchOS |
| Live trip outside the app | ActivityKit and WidgetKit | Compact, minimal, expanded, Lock Screen and a small layout for the Watch |
| Widgets, complications | WidgetKit with App Intents | |
| Location | Core Location | "While using" plus a running trip, which starts with the app open; "always" only if the test ride shows it's needed |
| Phone and Watch | WatchConnectivity | The trip and saved items. The Watch can also call the API itself |
| On-device data | Codable files | Saved items (`saved.json`) and what the account had last (`account.json`), both in the phone's backup, the running trip (`trip.json`, without the rider's position, deleted when it ends) and copies of public timetable data (`copies/`, not in the backup, days older than two weeks removed). Never what leaves near the rider: its distances tell where they were. The city and theme are in `UserDefaults`. All of it moves to an App Group with the first widget. The Live Activity doesn't need one: the app sends it everything it shows |
| Language | iOS keeps it for each app | Settings links to Loopi's page in iOS Settings, so the system's questions, widgets and the Live Activity follow it too |
| Subscription | StoreKit 2 | |
| Strings | String Catalogs | Bulgarian, English, Ukrainian, German |
| Tests | Swift Testing; XCUITest for the main flow | |

No third-party package beyond the OpenAPI runtime, MapLibre and Phosphor icons without a reason written here.

### 3.1 LoopiKit

One local Swift package, so the app, widgets and Watch share code instead of copying it.

| Module | Holds | Knows about |
|---|---|---|
| `LoopiAPI` | Generated client, errors, retries, the account and its session (`AccountClient`) | |
| `LoopiCore` | Models, the trip engine, best route, live or scheduled, clock | Nothing Apple-specific, no UI: plain, fast tests |
| `LoopiStore` | The rider's city and theme, saved items (`SavedStore`) and what the account knows of them, the session in the Keychain, offline copies (`OfflineCopies`), the running trip (`LiveTripStore`) | `LoopiCore` |
| `LoopiMap` | `TransitMap` on iPhone: MapLibre, Loopi's map style, and the stops, vehicles, route and rider on it. Nothing outside it knows MapLibre | `LoopiCore`, `LoopiDesign` |
| `LoopiDesign` | Colours, texts, icons, glass, background, buttons, chips, line number, status, ride bar, the bar beside a line's stops (`LineRail`), the vehicle in its ball, the markers of the map, the road of Now (`RoadLayout`) | `LoopiCore` (the kinds of vehicle) |

The **trip engine** is a port of the tested logic in the Expo app (`apps/mobile/src/features/trip/` in the tag `expo-app-final`): steps, off route, weak GPS, missed ride. `LiveTrip` is the trip, `TripMoment` where it stands at a moment, `TripGlance` the little that the Dynamic Island and the Lock Screen show. Its test cases are in `contracts/fixtures/trip/`, so Android can pass the same ones.

The generated types stay inside `LoopiAPI`: it answers with `LoopiCore`'s models and one `LoopiError` (offline, refused with the API's code, unreadable). A module is added when the first screen needs it.

**Now** asks `POST /v1/departures/nearby` every 20 seconds while something is live, else every minute, and only while the app is open. Between two answers the phone counts down by itself (`NearbyDepartures.current`): what has left goes away, and a live time without news for 90 seconds becomes the timetable's again.

**The map style** is one drawing, `design/map/style.json`, that `make generate` copies into `LoopiMap`. Words that start with `@` in it are filled in on the phone: the colours of the theme (`@map.land`), the names' language (`@name`) and the phone's text size (`@textScale`). Android can fill in the same words.

**On the map** the markers are the SwiftUI views of `LoopiDesign`, drawn once as pictures: MapLibre moves pictures smoothly, not views. The app loads all stops of the city once and keeps them in memory. It asks for the vehicles of a part 1.5 times as wide as the screen every 15 seconds, and at once when the rider moves out of it. From far away there are no markers: one answer covers 5 km. Sofia gives one pole an id for each kind of vehicle that stops there; `StopPoles` makes one stop of them.

A vehicle glides from its last position to the new one in 2 seconds (`VehicleGlide`); it jumps when it is more than 800 m away or motion is reduced. While the rider follows a vehicle or looks at a line, the map shows its route and only its vehicles. How far a vehicle is on its way is worked out on the phone, from its position and the line's path (`RoutePath`).

**The Xcode project** is a plain one with folders that Xcode reads by itself, so a new file never changes `project.pbxproj`. Settings that differ per person or place are in `apps/ios/Config/`: `Local.xcconfig` (git-ignored) holds the signing team and, when wanted, another API address. The hosted address is never in the repository.

### 3.2 How the live trip stays up to date

1. **Start trip** starts the Live Activity while the app is open, as iOS requires.
2. The app keeps getting the rider's location in the background, moves the trip engine on and updates the activity. The activity itself can't use the network or location.
3. The app reads live vehicle data from our API every 15 seconds while the trip runs.
4. The app also plans its alerts as local notifications, at the times it knows now, so they come even when iOS has stopped it. Opened again, the app goes on with the trip.
5. Not built yet (needs the paid Apple Developer account): if iOS stops the app, or the rider doesn't share location, the server sends updates through Apple's push service, using the activity's push token. Pushes have an hourly budget, so only real changes are sent: a new delay, the next step, get off.
6. Every update counts as stale after 2 minutes. The activity then says so and shows clock times instead of minutes.

Limits to design for: 4 KB of data in an activity, about 160 points of height on the Lock Screen, 8 hours running.

---

## 4. Android and Wear OS (phase 8)

Kotlin, Jetpack Compose, Compose for Wear OS, MapLibre Native, a client generated from the same contract, and the trip as an Android Live Update notification. Versions are chosen when the phase starts.

---

## Website

Apple requires a support address with real contact details and a privacy policy for every app. `apps/site` holds those pages and the landing page. It isn't a web version of the app and doesn't call the API.

| Area | Choice | Note |
|---|---|---|
| Framework | Next.js 16, App Router, React 19 | The user's choice, 24 Dec 2026. Every page is static |
| Styles | Tailwind CSS 4 | Aura colours as CSS variables, copied from `design/tokens.json` |
| Components | shadcn/ui on Base UI | The user's choice, 24 Dec 2026. Its code lives in `src/components/ui`, reshaped to Aura; only what the pages need (now: button, menu) |
| Icons | Phosphor (`@phosphor-icons/react`) | The same set as the apps |
| Motion | CSS, and one small client component that sees what scrolls in | No animation library: the page only needs entrances |
| Fonts | Manrope and Nunito through `next/font` | Served by the site itself |
| Languages | `/bg`, `/en`, `/uk`, `/de`; texts in typed files in `src/i18n` | No translation library: the pages are static. An address without a language redirects to the visitor's |
| Hosting | Railway for now | The user's choice, 24 Dec 2026. `apps/site/Dockerfile`, set up as in `deploy/railway.md`, step 4 |

---

## 5. Backend

### 5.1 Packages and rules

| Area | Package | Version | Note |
|---|---|---|---|
| Framework | `@nestjs/core` on Express | 12 | |
| Database | `drizzle-orm` + `pg` | 0.45 | Schema in TypeScript; SQL migrations from `drizzle-kit`, run at start-up |
| OpenAPI | `@nestjs/swagger` | 12 | Writes the OpenAPI document that every client is generated from |
| Validation | `class-validator`, `class-transformer` | | Global `ValidationPipe`; bad input is `invalid_request` |
| Config | `@nestjs/config` + `zod` | | Environment checked at start-up |
| Rate limits | `@nestjs/throttler` | | Per IP and route. Loose, because riders on mobile data can share one address: 600 a minute, 300 for places, 120 for plans. Sign-in is much tighter |
| Passwords | `@node-rs/argon2` | | argon2id |
| Tokens and ID tokens | `jose` | | HS256 access tokens; Google and Apple JWKS checks |
| Email | `nodemailer` | | Mailpit in development |
| Tests | `jest`, `supertest` | | Database tests use the Docker PostgreSQL. NestJS 12 ships ES modules, so Jest runs with `--experimental-vm-modules` |

- Modules call each other only through exported services and never query each other's tables.
- Controllers stay thin; logic lives in services.
- External services (OpenTripPlanner, Photon, live feeds, push, mail, alarms) sit behind interfaces, provided by Nest's dependency injection.
- Time comes from an injectable `Clock`, so time-based rules are testable.
- Errors always have the shape `{ "error": { "code", "message" } }`.

### 5.2 Modules

| Module | Owns | Status |
|---|---|---|
| `cities` | The list of cities: area, centre, time zone, timetable dates, data credit | Built |
| `journeys` | Plans, lines, stops, timetables, and the vehicles and alerts with their names | Metro, tram, trolleybus and bus in four cities, with each feed's names made readable in Bulgarian and Latin letters. Live in Sofia |
| `live` | Live feeds, positions, delays, alerts, feed age | Built, with Sofia's adapter. It knows only ids, so it needs no other module |
| `alarms` | Messages to whoever runs Loopi, once for each problem | Built |
| `places` | Address search, within one city | Built |
| `trips` | Push tokens of running trips, updates to Apple | New |
| `auth`, `users` | Accounts, and saved lines, stops and places (`users/saved.*`) | Built. Used when the rider signs in |

### 5.3 Live data

- Each source has an **adapter** behind one `LiveFeed` interface. GTFS-Realtime is the first; a city with another format gets its own adapter.
- The API reads a feed once for everyone and keeps the latest state in memory: positions every 10 seconds, delays every 20, alerts every 5 minutes. Phones never call a city's servers.
- Each answer says where its times come from, and when the position was seen:
  - `live`: a vehicle heard from in the last 90 seconds is on the trip.
  - `estimated`: the city expects another time than the timetable's, but no vehicle is seen. Also a time taken from an earlier week, after a timetable has ended.
  - `scheduled`: all the rest, also when the feed only repeats the timetable.
- A line with live data shows only real vehicles. A trip without one isn't drawn where the timetable would put it.
- How live a line is (`full`, `positions`, `none`) is worked out from how fresh its feed is, so a dead feed turns itself off. It is kept per line, because Sofia's metro has no live data while its buses do.
- OpenTripPlanner reads the same delays **from our API, never from the city**, so plans take them into account. When a feed stops, OpenTripPlanner would keep the last delays and call them live, so after 90 seconds the API hands it an empty feed, which clears them (tested 24 Dec 2026). The address is `/v1/internal/{city}/trip-updates`, not in the contract. It answers only to `LOOPI_FEED_TOKEN`, or without one to the same machine, because a city's feed isn't ours to publish.

**Renewing the timetables:** GitHub Actions asks Railway for a new OpenTripPlanner image every night at 01:50 UTC (`.github/workflows/timetables.yml`), just after Sofia publishes its timetable at about 03:35. The build fetches every feed, refuses one that is cut or empty, and builds the graph. When it fails, the version that runs stays, and GitHub sends an email. The graph keeps a year of past days: with a week, as before, a rebuild after 31 Dec would have dropped Varna and Plovdiv completely, with no last week to estimate from (tried 24 Dec 2026). The API keeps lines and stops for 10 minutes, so it follows a new graph by itself.

**Alarms:** the API checks its data every minute and sends one message when a problem starts and one when it's over, as plain text to `LOOPI_ALARM_URL`. Not by email, which Railway's smaller plans don't let out over SMTP. It tells when:

- a live feed has had no fresh times or vehicles for 5 minutes, between 06:00 and 23:00
- most live trips aren't in our timetable, for 15 minutes: their ids changed and we missed it
- the timetables weren't renewed for 3 days
- a city's timetable ends within 14 days, and again when it has ended
- OpenTripPlanner doesn't answer for 5 minutes

It can't tell when the API itself is down.

**Sofia:** `https://gtfs.sofiatraffic.bg/api/v1/` with `static`, `trip-updates`, `vehicle-positions` and `alerts`. Checked on 24 Dec 2026: every trip in the live ones was in that day's timetable. Delays come as clock times, positions without a heading (we take it from the line's path), alerts as HTML in Bulgarian and English, once for each line and with new ids on every read, so we join them by their text. About half the trips have no vehicle. Metro is only in the timetable.

**Varna, Burgas, Plovdiv:** no address we are allowed to use yet (scope, section 2). The timetables come through the national access point, `sipbg.gov.bg/bgnap`, where each upload gets a new address, so we follow them through the Mobility Database.

---

## 6. Data and infrastructure

| Component | Choice | Note |
|---|---|---|
| Database | PostgreSQL 18 + PostGIS | As now |
| Routing | OpenTripPlanner 2.10 | One graph; each feed has its city as id, so `varna:123` and `sofia:123` can't clash. Measured with four cities and live data: about 1.2 GB when serving, so a 2 GB machine with a 1 GB heap |
| Streets | OpenStreetMap Bulgaria, cut to the four cities' areas | Attribution |
| Map tiles | OpenFreeMap | Free, no key, attribution. Check it can carry a public release, else host tiles ourselves |
| Place search | Our own Photon | Already holds all of Bulgaria |
| Email | Mailpit in development; a mail service still to choose for release | Password codes |
| Hosting | Railway, stopped since 17 Dec 2026 to save costs | Started again for the first test riders |

---

## 7. Data model

| Group | Tables |
|---|---|
| Kept | `users`, `auth_identities`, `password_credentials`, `refresh_tokens`, `password_resets`, `saved_places`, `user_photos`, `favourite_stops`, `favourite_lines` |
| New | `trip_subscriptions`: push token, trip, vehicles, expiry. No rider position. Deleted when the trip ends |
| Removed on 24 Dec 2026 | `ticket_products`, `orders`, `payment_preferences`, `tickets`, `transfers`, `signing_keys`, and `devices`, which held the keys for ticket QR codes |

Cities are settings in the code, not a table: adding one is a change that needs its feeds and tests anyway. Times are stored in UTC and shown in the city's time zone.

---

## 8. API outline

Base path `/v1`. Ids carry their city (`varna:…`).

| Area | Endpoints |
|---|---|
| Cities | `GET /cities` |
| Nearby | `POST /departures/nearby` (a POST so the position stays out of addresses and logs) |
| Lines and stops | `GET /lines?city=` · `GET /lines/{id}` (a day; at each stop its first and last time, and today the next two, live where there is news) · `GET /lines/{id}/vehicles` · `GET /stops?city=` · `GET /stops/{id}/departures` (a whole day) · `GET /stops/{id}/departures/next` |
| Vehicles | `POST /vehicles/nearby` (live ones only; a POST for the same reason) · `GET /vehicles/{id}`, with the stops ahead |
| Alerts | `GET /alerts?city=`. `available` is false when a city has none to read: the app must not say that all is as planned. Sofia's `ends_at` often contradicts the notice's own text, and its `lines` can miss some, so the app shows neither an end nor "every other line runs" |
| Places | `POST /places/search` · `POST /places/reverse` (POST for the same reason) |
| Planning | `POST /journeys/plan` |
| Trips | `POST /trips` · `PATCH /trips/{id}` (new push token) · `DELETE /trips/{id}` |
| Account | `/auth/…`: register, login, token, logout, password, Google, Apple · `GET`, `PATCH`, `DELETE /me` and its photo · `GET`, `POST /me/saved` (section 9) |

The app polls: every 15 seconds for what is on screen, nothing in the background except a running trip.

---

## 9. Accounts

An account is **optional** (scope, section 6.5). Without one, saved items live on the device and in the rider's iCloud. With one, saved stops, lines and places also go to the API, so they follow the rider to every phone. Saved trips come with the live trip (phase 5) and have no table in the API yet. Recent places stay on the phone.

**Saved items on every phone:** a phone keeps what the account had when they last spoke (`account.json`, `AccountLink`). It sends only its own changes since then to `POST /me/saved`, which makes all of them or none, and takes the whole answer as the truth. Asking twice changes nothing more, so a lost answer does no harm. This is why two phones can change things offline and nothing comes back from the dead. The rules are in `LoopiCore` (`SavedItems+Account`), without network or disk, with their tests.

- It speaks to the account when the app opens, a moment after a change and after signing in; after a failure again in a minute.
- The account keeps only ids of lines and stops. The phone asks for their names; one that a timetable doesn't have any more isn't shown and isn't removed.
- At most 200 lines, stops and places each.
- The session is in the phone's Keychain. A session without `account.json` belongs to an app that was deleted, and counts as logged out.

The server side works like this:

Setup steps: [docs/sign-in-providers.md](docs/sign-in-providers.md).

| Method | Needs | Default | Server setting |
|---|---|---|---|
| Email and password | Nothing | On | |
| Google | Free Google Cloud OAuth client | Off until configured | `LOOPI_GOOGLE_CLIENT_IDS` |
| Apple | Paid Apple Developer Program membership | Off until configured | `LOOPI_APPLE_CLIENT_IDS` |

**Email and password:** passwords are 8 to 128 characters and stored as argon2id hashes (19 MiB, 2 passes, 1 thread; the parameters live in each hash, so they can be raised later). A wrong password and an unknown email get the same answer and take as long. 10 wrong passwords in a row lock the account for 15 minutes; on top of that each IP gets 10 sign-ups and 30 sign-ins a minute. An email that already has an account, Google and Apple included, can't register again. "Forgot password?" emails a 6-digit code (`LOOPI_SMTP_ADDR`, Mailpit locally): one email a minute per account, a new request replaces the old code, and a code works for 15 minutes and 5 tries. Only an HMAC of it is stored. Unknown emails get the same answer. Without a mail server it answers `mail_unavailable`, for every email. Setting the new password signs the rider in, ends the account's other sessions and lifts a lock. 

**Google and Apple:** the app sends the provider's ID token; the server checks its signature against the provider's published keys, the issuer, the audience (the client IDs above), expiry, and for Apple the nonce. A verified email joins an existing account with that email; an unverified one gets its own account.

**Sessions:** a 15-minute access token and a 30-day refresh token, stored as a SHA-256 hash. Each refresh replaces the token. A used one works again only when its answer got lost on the way (bad signal): within 24 hours, and only while nobody has used the token that was in that answer. Otherwise two have the session, and every token from that sign-in is revoked.

`LOOPI_AUTH_SECRET` (32+ bytes) signs access tokens. Without it the API makes a random one at start-up, so sessions end on restart.

---

## 10. Security checklist

- No keys in the apps. The Apple push key lives only in the server's settings.
- Rate limits on every route; tighter on search and planning.
- Rider positions are never stored or logged, and never put in an address.
- Data from city feeds is untrusted: checked and size-limited before use.
- `.env`, keys, feeds and map data are git-ignored.

---

## 11. Testing

| Level | Tool | Focus |
|---|---|---|
| API | Jest, supertest against PostgreSQL | Cities, planning, live feeds from recorded samples, stale and broken feeds |
| Swift logic | Swift Testing in LoopiKit | Trip engine, live or scheduled, best route |
| Shared cases | `contracts/fixtures/` | The same recorded trips give the same steps on every platform |
| Screens | SwiftUI previews and snapshots | Both themes, Bulgarian, large text, greyscale |
| Main flow | XCUITest | Now → route → trip (simulated) → arrive |
| Real life | A ride in each city | Locked phone, Dynamic Island, Watch, battery |

---

## 12. Development machine

Checked on 24 Dec 2026: Xcode 27.3 with the iOS and watchOS 27.3 SDKs, and watchOS simulators from 10.0 to 27.2. Node 24, pnpm 11 and Docker as before. Still needed: a paid Apple Developer account for push updates and the App Store, and an Apple Watch for real tests.
