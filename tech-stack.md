# Loopi: Tech Stack

Related documents: [project-scope.md](project-scope.md) · [implementation-plan.md](implementation-plan.md)

Versions below were checked on **2026-12-07**, when the app moved from Flutter and Go to Expo and NestJS. Exact versions are pinned in each `package.json` and `pnpm-lock.yaml`.

---

## 1. Architecture

```
┌──────────────────────────────┐
│   Expo app (React Native)    │
│   iOS + Android              │──── map tiles ────▶ OpenFreeMap
│   secure store + device keys │
└──────────────┬───────────────┘
               │ HTTPS / JSON, typed client from openapi.json
┌──────────────▼───────────────┐
│   NestJS API (one service)   │──── place search ─▶ Photon
│   auth · transit · fares     │
│   orders · tickets           │──── GraphQL ──────▶ OpenTripPlanner
└────┬───────────────┬─────────┘                         ▲
     │               │                                   │
 PostgreSQL        Mailpit                      GTFS feed + OSM extract
 + PostGIS       (dev email)
```

**Key choices**

| Decision | Choice | Why |
|---|---|---|
| Language | TypeScript on both sides | One language for the app, the API and the shared client |
| Backend shape | One modular NestJS service (a modular monolith) | Simple to run and review; modules can be split later |
| Routing | OpenTripPlanner, behind our API | Mature transit routing; writing a good router is a project of its own |
| App talks to | Only our API (plus map tiles) | Providers can be swapped without an app change |
| API style | REST; the OpenAPI document is generated from the NestJS controllers and DTOs | The code is the contract; the app's typed client is generated from it, and CI fails if it drifts |
| Repository | pnpm workspace | `apps/mobile`, `apps/api`, `packages/api-client` |
| Cache or queue | None in v1 | Not needed at this size |

---

## 2. Mobile (Expo)

| Area | Package | Version | Note |
|---|---|---|---|
| Framework | `expo`, `react-native`, `react` | SDK 58 (RN 0.88, React 19.3) | Development builds (`expo-dev-client`), not Expo Go: the app has native modules and Apple targets |
| Navigation | `expo-router` | 58 | File-based routes; tabs Plan · Tickets · Schedule · Settings |
| Styling | `nativewind` + `tailwindcss` 3 | 4.2 | Tokens in `tailwind.config.js` as CSS variables in `global.css`, light at the root and dark under `prefers-color-scheme`; the brand screens override them with `vars()` |
| Server state | `@tanstack/react-query` | 5 | Caching, retries, offline-friendly |
| Offline timetable | `@tanstack/react-query-persist-client`, `@tanstack/query-async-storage-persister`, `@react-native-async-storage/async-storage` | 5, 5, 2 | Stops, lines and timetables kept on the phone for a week; public data only |
| Local state | `zustand` | 5 | Session and small app state |
| API client | `openapi-fetch` + generated types | 0.17 | From `packages/api-client` |
| Localisation | `i18next`, `react-i18next`, `expo-localization` | | English and Bulgarian JSON files |
| Icons | `phosphor-react-native` | 3 | Regular; Fill for active states; Duotone for ticket cards, onboarding, empty states |
| Fonts | `@expo-google-fonts/inter`, `@expo-google-fonts/nunito` | 0.4 | Loaded at start with `expo-font`. Inter for all text; Nunito Black only for the wordmark |
| Glass | `expo-glass-effect` | 58 | Liquid Glass for the search card and the tab bar's selection pill on iOS 26; elsewhere the frosted `glass` token |
| Secure storage | `expo-secure-store` | | Refresh token and device keys |
| Sign-in | `expo-apple-authentication`, `@react-native-google-signin/google-signin` | | Off until configured |
| Map | `@maplibre/maplibre-react-native` | 11 | Loopi's own minimal style (`features/plan/map-style.ts`) on OpenFreeMap tiles |
| Location | `expo-location`, `expo-task-manager` | | Foreground first; background for the live trip |
| Camera | `expo-camera` | 58 | Scanning a friend's claim QR; no microphone |
| QR | `react-native-qrcode-svg`; `expo-camera` for the claim QR | | |
| Signatures | `@noble/ed25519` | | Device signatures for the ticket QR frames |
| Animation | `react-native-reanimated` | | Respects reduce motion |
| Notifications | `expo-notifications` | | Local notifications only: trip alerts are scheduled by the timetable at trip start and shown sooner by the background location task; ticket expiry warnings are scheduled for each active ticket and kept in step with the ticket list. Remote push is off (`enableRemoteNotifications: false`), so a free Apple ID can sign the iOS build |
| Apple targets | `@bacons/apple-targets`, `expo-live-activity` | | Watch app, widgets, Live Activities (Phase 8b) |
| Tests | `jest-expo`, `@testing-library/react-native` | | |

### 2.1 App structure

```
apps/mobile/
  app/                    # Expo Router routes
    _layout.tsx           # fonts, theme, providers, auth gate
    (auth)/               # splash, sign-in, create-account, forgot-password
    (tabs)/               # plan, tickets, schedule, settings
  src/
    core/                 # api client, config, session, i18n, theme
    design/               # components: buttons, cards, brand background, logo
    features/<name>/      # feature code: api, hooks, components
  locales/                # en.json, bg.json, uk.json, de.json
  global.css  tailwind.config.js
```

The app is feature-first. Screens stay thin; logic lives in hooks and plain functions that are tested without rendering.

### 2.2 Performance practices

- Lists use `FlatList` (or FlashList where long) with stable keys.
- Map annotations are batched in one source, not one view per stop.
- Animations run on the UI thread with Reanimated.
- Images and fonts are bundled; nothing blocks the first frame except the font load.

---

## 3. Backend (NestJS)

| Area | Package | Version | Note |
|---|---|---|---|
| Framework | `@nestjs/core` on Express | 12 | |
| Database | `drizzle-orm` + `pg` | 0.45 | Schema in TypeScript; SQL migrations from `drizzle-kit`, run at start-up |
| OpenAPI | `@nestjs/swagger` | 12 | Writes `apps/api/openapi.json`; `openapi-typescript` turns it into the app's types |
| Validation | `class-validator`, `class-transformer` | | Global `ValidationPipe`; bad input is `invalid_request` |
| Config | `@nestjs/config` + `zod` | | Environment checked at start-up |
| Rate limits | `@nestjs/throttler` | | Per IP |
| Passwords | `@node-rs/argon2` | | argon2id |
| Tokens and ID tokens | `jose` | | HS256 access tokens; Google and Apple JWKS checks |
| Email | `nodemailer` | | Mailpit in development |
| Tests | `jest`, `supertest` | | Database tests use the Docker PostgreSQL. NestJS 12 ships ES modules, so Jest runs with `--experimental-vm-modules` |

### 3.1 Service structure

```
apps/api/
  src/
    main.ts  app.module.ts
    common/               # error filter, clock, config, guards
    database/             # Drizzle client, schema, migrator
    health/
    users/                # users table, profile
    auth/                 # passwords, sessions, resets, providers
    mail/                 # Mailer interface; SMTP and in-memory versions
  drizzle/                # generated SQL migrations
  openapi.json            # generated, committed
  test/                   # e2e tests
```

- Modules call each other only through exported services and never query each other's tables.
- Controllers stay thin; logic lives in services.
- External services (OpenTripPlanner, Photon, payments, mail) sit behind interfaces, provided by Nest's dependency injection.
- Time comes from an injectable `Clock`, so expiry is testable.
- Errors always have the shape `{ "error": { "code", "message" } }`.

---

## 4. Data and infrastructure

| Component | Choice | Note |
|---|---|---|
| Database | **PostgreSQL 18** + PostGIS, image `imresamu/postgis:18-3.6` | Community build with arm64 support; the official `postgis/postgis` image is amd64 only. PostgreSQL 19 was released on 2026-11-19; stay on 18 until tools have settled |
| Routing | **OpenTripPlanner 2.10.0**, official container, GTFS GraphQL API | [Releases](https://github.com/opentripplanner/OpenTripPlanner/releases) |
| Street data | OpenStreetMap Bulgaria extract, cut to the Varna area | |
| Map tiles | [OpenFreeMap](https://openfreemap.org/) | Free, no key, attribution required |
| Place search | Our own [Photon](https://github.com/komoot/photon) 1.3 through our backend, with Bulgaria's places from GraphHopper's weekly Photon dump, imported with Bulgarian and English names | Runs in Docker beside the other services (`pnpm geocoder:data`, `pnpm geocoder:build`, `pnpm geocoder`, port 2322). Chosen on 8 Dec 2026 after the public server stopped answering searches: it is fair use only with no uptime promise, and stays usable as a fallback through `LOOPI_PHOTON_URL`. Cache and rate limit. Stops are searched in our own database. OpenStreetMap data, ODbL. |
| Email (dev) | Mailpit | Catches email locally: password reset codes now, receipts later |
| Local run | Docker Compose | `postgres`, `mailpit`; `otp` in the `routing` profile, on port 8180 |
| CI | GitHub Actions | Lint, typecheck, test, generated client check |

### 4.1 Repository layout (monorepo)

```
loopi/
  apps/mobile/          # Expo app
  apps/api/             # NestJS API
  packages/api-client/  # types generated from apps/api/openapi.json
  deploy/               # docker-compose.yml (development), railway.md and otp/ (hosted test server), eas-update.md (app updates)
  scripts/              # dev.sh, with-env.sh (loads .env), db-reset.sh, fetch-data.sh (GTFS and OSM)
  data/                 # git-ignored
  package.json  pnpm-workspace.yaml  tsconfig.base.json
  project-scope.md  implementation-plan.md  tech-stack.md
  CLAUDE.md  README.md
```

---

## 5. Data model

| Group | Tables | Main fields |
|---|---|---|
| Identity | `users`, `auth_identities`, `password_credentials`, `refresh_tokens`, `devices` | role, locale; password and token hashes; device public key |
| Personal | `saved_places`, `favourite_stops`, `favourite_lines` | label, point |
| Transit | `feed_versions`, `routes`, `trips`, `stops`, `stop_times`, `shapes`, `calendar`, `calendar_dates` | mirrors GTFS; geometry columns |
| Sales | `ticket_products`, `orders`, `payment_preferences` | code, duration, price in cents, group or personal; riders, total, status (pending, paid, declined), idempotency key unique per rider, and the payment's provider, reference and label (no separate payments table: one order is paid once); the rider's default payment method (only the choice, cards stay with the provider) |
| Tickets | `tickets` (built), `transfers` | owner, order (the group), duration, personal, for a companion, ready until, activated at, valid until; status is worked out from the times. Claim code hash and expiry for transfers |
| Keys | `signing_keys` | key ID and public key |

Money is stored as integer cents. Times are stored in UTC and shown in `Europe/Sofia`.

---

## 6. API outline

Base path `/v1`.

| Area | Endpoints |
|---|---|
| Auth | `GET /auth/providers` · `POST /auth/register` · `POST /auth/login` · `POST /auth/password/forgot` · `POST /auth/password/reset` · `POST /auth/oauth/{provider}` · `POST /auth/refresh` · `POST /auth/logout` |
| Me | `GET, PATCH, DELETE /me` (PATCH sets the name and `locale`, `en` or `bg`: the app sends `bg` for Ukrainian and `en` for German, for the script of stop names and emails; DELETE removes the account and keeps its orders without the rider) · `GET, PUT, DELETE /me/photo` (a JPEG or PNG up to 512 KB, resized on the phone, kept in `user_photos` and readable only by its owner) · `GET, POST /me/places`, `PATCH, DELETE /me/places/{id}` (home, school and gym once each; up to 20) · `GET /me/favourites`, `PUT, DELETE /me/favourites/lines/{id}` and `/me/favourites/stops/{id}` (timetable ids; up to 30 of each; starring twice changes nothing) · `PUT /me/device` |
| Transit | `GET /lines` · `GET /lines/{id}` (built: directions with their stops and the main route's shape as an encoded polyline) · `GET /lines/{id}/vehicles` (built: where each running trip should be now by the timetable, placed along the pattern's shape; not live) · `GET /stops` (built: every stop, from OpenTripPlanner, kept an hour; the map draws them from street zoom) · `GET /stops/{id}/departures` |
| Places | `GET /places/search` · `GET /places/reverse` (built: Photon, `LOOPI_PHOTON_URL`) |
| Planning | `POST /journeys/plan` (built: OpenTripPlanner, `LOOPI_OTP_URL`). The best ticket (scope 6.4) is worked out in the app from `GET /products` and the rider's tickets, so it needs no endpoint and works offline (`features/tickets/recommend.ts`) |
| Sales | `GET /products` · `POST /orders` (pays at once) · `GET /orders` (each with an order number such as `LP-4F7K-2941`) · `POST /orders/{id}/receipt` (emails it) · `GET /payment-methods` · `PUT /payment-methods/default` (built) |
| Tickets | `GET /tickets` · `POST /tickets/activate` · `GET /tickets/{id}/credential` (built) |
| Sharing | `POST /transfers` · `GET /transfers` · `GET /transfers/{code}` · `POST /transfers/{code}/claim` · `DELETE /transfers/{id}` |
| Keys | `GET /ticket-keys` (built): public signing keys for the operator's checking tools |

`POST /orders` requires an `Idempotency-Key` header, so a retry never pays twice: the same key returns the same order (or the same refusal), and a key reused for a different order is refused. After a declined payment the app sends a new key. `POST /tickets/activate` is idempotent by state: activating an active ticket returns it unchanged, and it activates every ticket the rider still holds from the same order. While the rider's own ticket runs, activating another is refused with `ticket_already_active` unless `for_companion` is set (not for week or month passes: `personal_ticket`), and tickets bought with `activate_now` stay ready. Tickets started for a companion don't count as the rider's ride. The rider's tickets are locked for the check, so two requests at once can't both start one.

---

## 7. Offline ticket QR

1. The app creates an Ed25519 key pair once and registers the public key.
2. On activation the server signs a **credential**: ticket IDs, type, rider count, valid from and until, device public key, signing key ID.
3. Every 30 seconds the app builds a **frame**: the credential, the current time, and a device signature over both. The frame becomes the QR.
4. A checker (the operator's tools; in development, our command-line verifier) checks, offline:
   - the server signature, using the cached server public key,
   - the device signature,
   - the frame age (45 seconds at most),
   - the validity period.

**Apple Watch:** the watch has its own Ed25519 device key, registered through the phone. On activation the server signs a second credential for the watch key, so the watch can show the QR without the phone. Each credential is a device of the same ticket; using both at once shows up as two devices for one ticket.

The byte layout, the signatures and the rejection reasons are in `docs/ticket-qr.md`; `docs/ticket-qr-vectors.json` holds test vectors that the API and the app both pass. Built: `PUT /me/device` keeps one key per rider (a new phone replaces it), `GET /tickets/{id}/credential` signs one credential for every ticket of a purchase activated together, and the app keeps credentials in secure storage so the ticket shows with no connection. The server signing key comes from `LOOPI_TICKET_SIGNING_KEY`; `signing_keys` keeps every public key ever used, so older credentials still check. `pnpm verify-ticket` is the development checker.

**Known limits:** a copied QR works for up to 45 seconds; a wrong phone clock is corrected using the last known server time offset; moving a ticket to a new phone issues a new credential, which an offline checker can't compare with the old one, so moves are rate limited (not built yet: before launch).

---

## 8. Payments

A `PaymentProvider` interface with two implementations:

| Provider | Use |
|---|---|
| `fake` (default, built) | Always available; the `test_card` method pays and `test_card_declined` is declined |
| `stripe` (optional) | Test mode keys only, from local environment variables |

No card data touches our server. No live keys, ever.

---

## 9. Sign-in providers

Setup steps: [docs/sign-in-providers.md](docs/sign-in-providers.md).

| Method | Needs | Default | Server setting |
|---|---|---|---|
| Email and password | Nothing | On | |
| Google | Free Google Cloud OAuth client | Off until configured | `LOOPI_GOOGLE_CLIENT_IDS` |
| Apple | Paid Apple Developer Program membership | Off until configured | `LOOPI_APPLE_CLIENT_IDS` |

**Email and password:** passwords are 8 to 128 characters and stored as argon2id hashes (19 MiB, 2 passes, 1 thread; the parameters live in each hash, so they can be raised later). A wrong password and an unknown email get the same answer and take as long. 10 wrong passwords in a row lock the account for 15 minutes; on top of that each IP gets 10 sign-ups and 30 sign-ins a minute. An email that already has an account, Google and Apple included, can't register again. "Forgot password?" emails a 6-digit code (`LOOPI_SMTP_ADDR`, Mailpit locally): one email a minute per account, a new request replaces the old code, and a code works for 15 minutes and 5 tries. Only an HMAC of it is stored. Unknown emails get the same answer. Setting the new password signs the rider in, ends the account's other sessions and lifts a lock. 

**Google and Apple:** the app sends the provider's ID token; the server checks its signature against the provider's published keys, the issuer, the audience (the client IDs above), expiry, and for Apple the nonce. A verified email joins an existing account with that email; an unverified one gets its own account.

**Sessions:** a 15-minute access token and a 30-day refresh token, stored as a SHA-256 hash. Each refresh replaces the token; presenting a used one revokes every token from that sign-in.

**In the app:** with no session the app shows only the sign-in screens. That covers first launch, sign-out, and a refresh token the server rejects. Being offline keeps the session. "Continue as guest" opens the app for browsing until it is closed; it is not saved, so the next launch shows sign-in again.

`LOOPI_AUTH_SECRET` (32+ bytes) signs access tokens. Without it the API makes a random one at start-up, so sessions end on restart.

---

## 10. Security checklist

- Passwords: argon2id, 8+ characters, account locked for 15 minutes after 10 wrong tries.
- Refresh tokens: hashed, rotated, revoked on reuse.
- Claim codes: 7 symbols without look-alikes (no 0/O/1/I/L), stored only as a SHA-256 hash, single use, valid 24 hours, rate limited. One code can carry several tickets of a group order; they stay held for the friend (status `shared`) until claimed, revoked or expired.
- Server signing key kept outside the repository.
- Authorisation checked on every ticket by owner.
- `.env`, keys, GTFS and map data are git-ignored.

---

## 11. Testing

| Level | Tool | Focus |
|---|---|---|
| API unit | Jest | Ticket lifecycle, signatures, auth rules with a fake clock |
| API integration | Jest + supertest against PostgreSQL from `pnpm services` (or a CI service); each test file migrates a throwaway database | HTTP flows through the real app; skipped when the database isn't running |
| App unit | `jest-expo` | Session logic, API client refresh, trip state machine, QR frames, best ticket recommendation (a table test per scope example) |
| App components | `@testing-library/react-native` | Screens in both themes and languages |
| End to end | Maestro (later) | Plan → buy → activate → show QR |
| Contract | `openapi.json` and the generated client are committed; CI regenerates and fails on a difference | App and server agree |

The API and the app share test vectors for the QR format, so both sides are checked against the same bytes.

---

## 12. Development machine

Checked on this Mac on 2026-12-07:

| Tool | Found | Note |
|---|---|---|
| Node | 24.13.1 | Pinned by `.nvmrc` |
| pnpm | 11.10.0 | Pinned by `packageManager` in `package.json` |
| TypeScript | 6.0 | Not 7: the Nest CLI and its Swagger plugin need the 6.x compiler |
| Docker | 29.10.1 | PostgreSQL and Mailpit |
| Xcode | 27.2 | iOS development builds (`expo run:ios`) |
| Android SDK | API 36, emulator `Loopi_Pixel` | Android Studio 2026.2.2 |
