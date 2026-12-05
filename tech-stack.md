# Loopi: Tech Stack

Related documents: [project-scope.md](project-scope.md) · [implementation-plan.md](implementation-plan.md)

Versions below were checked on **2026-12-04**. Pin exact versions when the project is set up.

---

## 1. Architecture

```
┌──────────────────────────┐
│   Flutter app            │
│   (iOS + Android)        │──── map tiles ────▶ OpenFreeMap
│   local DB + secure keys │
└────────────┬─────────────┘
             │ HTTPS / JSON (local network in development)
┌────────────▼─────────────┐
│   Go API (one service)   │──── place search ─▶ Photon
│   auth · transit · fares │
│   orders · tickets       │──── GraphQL ──────▶ OpenTripPlanner
└────┬──────────────┬──────┘                         ▲
     │              │                                │
 PostgreSQL       Mailpit                   GTFS feed + OSM extract
 + PostGIS      (dev email)
```

**Key choices**

| Decision | Choice | Why |
|---|---|---|
| Backend shape | One modular Go service | Simple to run and review; modules can be split later |
| Routing | OpenTripPlanner, behind the Go API | Mature transit routing; writing a good router is a project of its own |
| App talks to | Only our API (plus map tiles) | Providers can be swapped without an app change |
| API style | REST with an OpenAPI contract | One source of truth for both sides |
| Cache or queue | None in v1 | Not needed at this size |

---

## 2. Mobile (Flutter)

The project uses Flutter **3.50.1** (Dart 3.14.0). On this version Material comes from the `material_ui` package, so import `package:material_ui/material_ui.dart`.

Installed and checked on 3.50: `material_ui`, `flutter_riverpod`, `go_router`, `phosphoricons_flutter`, localisation, `dio`, `flutter_secure_storage`, `google_sign_in`, `sign_in_with_apple`, `crypto`. The others below still need to be tried on 3.50 as they are added.

| Concern | Package | Version | Note |
|---|---|---|---|
| State | `flutter_riverpod` | 3.5.0 | Testable, little boilerplate |
| Navigation | `go_router` | 18.1.5 | Deep links, tab shell |
| HTTP | `dio` | 5.11.1 | Interceptors for auth and retry |
| Models | `freezed` + `json_serializable` | freezed 4.0.3 | Immutable models |
| Local database | `drift` | 2.35.4 | Offline cache |
| Secure storage | `flutter_secure_storage` | 11.2.0 | Refresh token and device key; the access token stays in memory |
| Google sign-in | `google_sign_in` | 7.2.0 | Returns an ID token the API verifies |
| Apple sign-in | `sign_in_with_apple` | 8.2.0 | iOS only; nonce hashed with `crypto` |
| Map | `maplibre_gl` | 0.28.1 | Open source, no map key. The newer `maplibre` package (0.4.1) is worth watching. |
| Location | `geolocator` | 14.1.2 | Foreground and background updates |
| Notifications | `flutter_local_notifications` | 23.0.4 | No push server needed |
| QR display | `pretty_qr_code` | 3.6.0 | Chosen over `qr_flutter`, last released in 2023 |
| QR scanning | `mobile_scanner` | 7.5.0 | Inspector mode |
| Signatures | `cryptography` | 2.9.0 | Ed25519 |
| Animation | `flutter_animate` | 4.5.2 | Small effects; last release 2024 |
| Rich animation | `rive` | 0.14.11 | Logo and success moments only |
| Icons | `phosphoricons_flutter` | 1.1.1 | Third-party Phosphor package with Duotone. The older `phosphor_flutter` 2.1.0 extends `IconData`, which is now `final`. |
| Localisation | `flutter_localizations` + `intl` (ARB files) | SDK | English and Bulgarian |
| Fonts | Inter | bundled | One family for the whole app; no runtime font download |
| Payments (optional) | `flutter_stripe` | 15.0.0 | Test mode only |

### 2.1 App structure

Feature-first, with three layers inside each feature.

```
apps/mobile/lib/
  app/            # bootstrap, router, theme
  core/           # api client, storage, location, errors, utils
  design/         # tokens, components, icons, motion
  features/
    onboarding/  auth/  explore/  planner/  trip/
    lines/  tickets/  sharing/  inspector/  profile/
      data/        # DTOs, repositories
      domain/      # entities, logic
      presentation/# screens, widgets, providers
  l10n/
```

### 2.2 Performance practices

- Impeller renderer (Flutter default on supported devices), `const` widgets, narrow rebuilds.
- Map overlays updated through map layers, not Flutter widgets on top.
- Location update rate adapts: frequent near stops, slower on long rides, off when no trip runs.
- Heavy parsing off the UI thread.
- Profile on a real mid-range Android phone, not only a simulator.

---

## 3. Backend (Go)

Latest stable Go: **1.27.4** ([source](https://go.dev/VERSION?m=text)).

| Concern | Choice |
|---|---|
| HTTP router | `chi` on `net/http` |
| API contract | OpenAPI 3, server stubs with `oapi-codegen` |
| Database access | `pgx` + `sqlc` (typed queries from SQL) |
| Migrations | `goose` |
| Config | Environment variables, `.env.example` in the repo |
| Auth | 15-minute JWT access token (HS256), 30-day rotating refresh token; see section 9 |
| Logging | `log/slog`, JSON, request IDs |
| Validation | From the OpenAPI schema plus domain checks |
| Rate limiting | Per account in the database (wrong passwords); per IP in memory |
| Tests | `testing`; database tests against PostgreSQL in Docker (a CI service in GitHub Actions) |
| Lint | `golangci-lint` |

### 3.1 Service structure

```
backend/
  cmd/api/            # server
  cmd/gtfsimport/     # timetable import
  cmd/seed/           # demo users, products, inspector
  internal/
    auth/  users/  transit/  planner/  fares/
    orders/  payments/  tickets/  transfers/  inspection/
    platform/         # db, http, config, mail, clock
  api/openapi.yaml
  db/migrations/  db/queries/
```

Rules: handlers stay thin; business logic lives in the module; modules call each other only through interfaces and never query each other's tables; external services sit behind interfaces; time comes from an injectable clock so expiry is testable.

---

## 4. Data and infrastructure

| Component | Choice | Note |
|---|---|---|
| Database | **PostgreSQL 18** + PostGIS, image `imresamu/postgis:18-3.6` | Community build with arm64 support; the official `postgis/postgis` image is amd64 only. PostgreSQL 19 was released on 2026-11-19; stay on 18 until tools have settled |
| Routing | **OpenTripPlanner 2.10.0**, official container, GTFS GraphQL API | [Releases](https://github.com/opentripplanner/OpenTripPlanner/releases) |
| Street data | OpenStreetMap Bulgaria extract, cut to the Varna area | |
| Map tiles | [OpenFreeMap](https://openfreemap.org/) | Free, no key, attribution required |
| Place search | Public [Photon](https://github.com/komoot/photon) API through our backend | Fair use only, no uptime promise. Bulgarian is not a listed language: request local names for BG and `en` for English, then verify. Cache and rate limit. Stops are searched in our own database. |
| Email (dev) | Mailpit | Catches email locally. Nothing sends email yet; kept for password reset and receipts |
| Local run | Docker Compose | `postgres`, `mailpit` |
| CI | GitHub Actions | Lint, test, build |

### 4.1 Repository layout (monorepo)

```
loopi/
  apps/mobile/
  backend/
  deploy/             # docker-compose.yml
  scripts/            # fetch GTFS and OSM, build graph
  data/               # git-ignored
  project-scope.md  implementation-plan.md  tech-stack.md
  CLAUDE.md
  Makefile
  README.md
```

---

## 5. Data model

| Group | Tables | Main fields |
|---|---|---|
| Identity | `users`, `auth_identities`, `password_credentials`, `refresh_tokens`, `devices` | role, locale; password and token hashes; device public key |
| Personal | `saved_places`, `favourite_stops`, `favourite_lines` | label, point |
| Transit | `feed_versions`, `routes`, `trips`, `stops`, `stop_times`, `shapes`, `calendar`, `calendar_dates` | mirrors GTFS; geometry columns |
| Sales | `ticket_products`, `orders`, `payments` | code, duration, price in cents; idempotency key |
| Tickets | `tickets`, `ticket_groups`, `activations`, `transfers` | owner, status, valid_from, valid_until; claim code hash, expiry |
| Control | `inspections`, `signing_keys` | result, scanned_at; key ID and public key |

Money is stored as integer cents. Times are stored in UTC and shown in `Europe/Sofia`.

---

## 6. API outline

Base path `/v1`.

| Area | Endpoints |
|---|---|
| Auth | `GET /auth/providers` · `POST /auth/register` · `POST /auth/login` · `POST /auth/oauth/{provider}` · `POST /auth/refresh` · `POST /auth/logout` |
| Me | `GET, PATCH, DELETE /me` · `/me/places` · `/me/favourites` · `PUT /me/device` |
| Transit | `GET /lines` · `GET /lines/{id}` · `GET /lines/{id}/vehicles` · `GET /stops?near=` · `GET /stops/{id}/departures` |
| Places | `GET /places/search` · `GET /places/reverse` |
| Planning | `POST /journeys/plan` · `POST /fares/recommend` |
| Sales | `GET /products` · `POST /orders` · `POST /orders/{id}/pay` · `GET /orders` |
| Tickets | `GET /tickets` · `POST /tickets/activate` |
| Sharing | `POST /transfers` · `GET /transfers/{code}` · `POST /transfers/{code}/claim` · `DELETE /transfers/{id}` |
| Inspector | `GET /inspector/keys` · `POST /inspector/scans` |

`POST /orders` and `POST /tickets/activate` require an idempotency key, so a retry never buys or activates twice.

---

## 7. Offline ticket QR

1. The app creates an Ed25519 key pair once and registers the public key.
2. On activation the server signs a **credential**: ticket IDs, type, rider count, valid from and until, device public key, signing key ID.
3. Every 30 seconds the app builds a **frame**: the credential, the current time, and a device signature over both. The frame becomes the QR.
4. The inspector app checks, offline:
   - the server signature, using the cached server public key,
   - the device signature,
   - the frame age (45 seconds at most),
   - the validity period.
5. Scans sync later, when repeats and revoked credentials are flagged.

**Known limits:** a copied QR works for up to 45 seconds; a wrong phone clock is corrected using the last known server time offset; moving a ticket to a new phone issues a new credential, which an offline inspector can't compare with the old one, so moves are rate limited.

---

## 8. Payments

A `PaymentProvider` interface with two implementations:

| Provider | Use |
|---|---|
| `fake` (default) | Always available; test cards can force success or decline |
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

**Email and password:** passwords are 8 to 128 characters and stored as argon2id hashes (19 MiB, 2 passes, 1 thread; the parameters live in each hash, so they can be raised later). A wrong password and an unknown email get the same answer and take as long. 10 wrong passwords in a row lock the account for 15 minutes; on top of that each IP gets 10 sign-ups and 30 sign-ins a minute. An email that already has an account, Google and Apple included, can't register again. There is no password reset yet. Sign-in used emailed codes until December 2026; migration 00003 removed accounts that only had a code sign-in.

**Google and Apple:** the app sends the provider's ID token; the server checks its signature against the provider's published keys, the issuer, the audience (the client IDs above), expiry, and for Apple the nonce. A verified email joins an existing account with that email; an unverified one gets its own account.

**Sessions:** a 15-minute access token and a 30-day refresh token, stored as a SHA-256 hash. Each refresh replaces the token; presenting a used one revokes every token from that sign-in.

**In the app:** with no session the app shows only the sign-in screens. That covers first launch, sign-out, and a refresh token the server rejects. Being offline keeps the session. "Continue as guest" opens the app for browsing until it is closed; it is not saved, so the next launch shows sign-in again.

`LOOPI_AUTH_SECRET` (32+ bytes) signs access tokens. Without it the API makes a random one at start-up, so sessions end on restart.

---

## 10. Security checklist

- Passwords: argon2id, 8+ characters, account locked for 15 minutes after 10 wrong tries.
- Refresh tokens: hashed, rotated, revoked on reuse.
- Claim codes: random, hashed, single use, rate limited.
- Server signing key kept outside the repository.
- Authorisation checked on every ticket by owner.
- Inspector endpoints require the inspector role.
- `.env`, keys, GTFS and map data are git-ignored.

---

## 11. Testing

| Level | Tool | Focus |
|---|---|---|
| Go unit | `testing` | Fare recommendation, ticket lifecycle, signatures |
| Go integration | PostgreSQL from `make up`, or a CI service; each test package migrates a throwaway database (`dbtest`) | Stores meet the same contract as the in-memory fakes; HTTP flows run through the real router |
| Flutter unit | `flutter_test` | Providers, trip state machine, QR frames |
| Flutter golden | `flutter_test` | Components in both themes and languages |
| End to end | `integration_test` | Plan → buy → activate → scan |
| Contract | OpenAPI validation | App and server agree |

Go and Dart share test vectors for the QR format, so both sides are checked against the same bytes.

---

## 12. Development machine

Checked on this Mac on 2026-12-04:

| Tool | Found | Action |
|---|---|---|
| Flutter | 3.50.1 (upgraded from 3.16.9) | OK |
| Go | 1.27.4 installed with goenv | Pinned by `.go-version` |
| Docker | 29.10.1 | OK |
| Xcode | 27.2 | The app builds and runs on an iOS 26.0 simulator. `flutter doctor` reports the iOS 27.2 simulator is not installed. |
| CocoaPods | 1.14.3 | Update to 1.16.2 or newer before adding native plugins |
| Android SDK | API 36, build tools 36.1.0, emulator `Loopi_Pixel` | Android Studio 2026.2.2 |
| Simulator app | Not in Xcode 27.2; `make dev` opens DeviceHub instead | iOS 27.2 simulator runtime not installed (Xcode → Settings → Components) |

A physical phone is needed to test the camera scanner and real background location. It must reach the backend over the local network.
