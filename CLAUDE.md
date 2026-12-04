# Loopi

*Hop on. Loop in.* A public transport tickets and journey app for young people in Varna, Bulgaria. Flutter app, Go backend.

**This is a portfolio project.** It runs locally, uses demo fares and simulated payments, and its tickets are not valid on real vehicles. Do not use any transport operator's name, logo or branding.

## Planning documents

Read the relevant one before starting a feature:

- `project-scope.md`: screens (numbered), ticket rules, design direction, quality targets
- `implementation-plan.md`: phases, tasks, definition of done
- `tech-stack.md`: architecture, packages, data model, API outline, offline QR design

If a decision changes, update the affected documents in the same change.

## Layout

```
apps/mobile/   Flutter app (iOS and Android)
backend/       Go API: cmd/, internal/<module>/, api/openapi.yaml, db/
deploy/        docker-compose.yml
data/          timetable and street data (git-ignored)
```

## Commands

| Command | Does |
|---|---|
| `make up` / `make down` | PostgreSQL and Mailpit |
| `make dev` | API plus the app on an iOS simulator and an Android emulator; `r` reloads both, `q` quits. Settings: `PLATFORMS`, `IOS_SIM`, `ANDROID_AVD`. The app gets the API address as `--dart-define=LOOPI_API_URL` (`10.0.2.2` on Android) |
| `make api` | Run the API on `127.0.0.1:8080` (needs `make up`). `make api`, `make up` and `make dev` read `.env` |
| `make generate` | Regenerate API types and routes (`oapi-codegen`) and queries (`sqlc`) after changing `openapi.yaml`, a migration or a query |
| `make app` | Run the Flutter app |
| `make test` | Go and Flutter tests. Database tests use the Docker PostgreSQL and are skipped when it isn't running |
| `make lint` | `go vet`, `golangci-lint`, `flutter analyze` |
| `make fmt` | Format both sides |

Go is pinned by `.go-version` (goenv). Flutter is 3.50.1.

## Library docs

Use the Context7 MCP server (`.mcp.json`) to look up current docs for packages and tools (Flutter packages, Go libraries, OpenTripPlanner, sqlc, oapi-codegen) instead of relying on memory.

## Backend notes

- Never edit generated code: `internal/api/api.gen.go`, `internal/*/*db/`. Change the contract or the SQL and run `make generate`; CI fails if they drift.
- Each module owns its tables and its queries file in `db/queries/`. Migrations run at API start-up.
- The signed-in user comes from `authn.FromContext`; endpoints that need one return 401 without it.
- A module's `MemoryStore` must pass the same store contract test as its `PostgresStore`.

## Flutter notes

- Import Material from `package:material_ui/material_ui.dart`, not `package:flutter/material.dart`.
- Localisation delegates: `AppLocalizations.delegate` plus `GlobalMaterialLocalizations.delegates` from `material_ui`.
- Icons come from `phosphoricons_flutter` (use the `PhosphorIcon` widget for Duotone). Don't add `phosphor_flutter`; it doesn't compile on this Flutter.
- Generated `app_localizations*.dart` files are git-ignored. Edit the `.arb` files.
- The Inter font is not bundled yet (Phase 1).
- Call the API through `apiDioProvider` (adds the access token, refreshes once on 401) and wrap calls in `guardApi`, which throws `ApiException` with the API's error code.
- Build settings come from `--dart-define`: `LOOPI_API_URL`, `LOOPI_GOOGLE_IOS_CLIENT_ID`, `LOOPI_GOOGLE_SERVER_CLIENT_ID`. See `core/config/app_config.dart`.
- Widget tests use `pumpLoopi` from `test/helpers/fakes.dart`, which swaps the network and secure storage for fakes.

## Architecture rules

- The backend is a **modular monolith**, not microservices. Keep it that way unless asked.
- Modules call each other only through interfaces and never query each other's tables.
- HTTP handlers stay thin; logic lives in the module.
- External services (OpenTripPlanner, Photon, payments, mail) sit behind interfaces.
- Time comes from an injectable clock so ticket expiry is testable.
- Update `backend/api/openapi.yaml` before changing either side of an endpoint.
- The app talks only to our API, plus the map tile server.
- Money is integer euro cents. Times are stored in UTC and shown in `Europe/Sofia`.
- The app is feature-first: `lib/features/<name>/{data,domain,presentation}`.

## Design rules

- Font: **Inter**. Icons: **Phosphor** (Regular; Fill for selected; Duotone for ticket cards, onboarding, empty states).
- Colours are pastel: lavender `#B5A8FF`, lime `#DCF2A4`, peach `#FFC2B8`, all with ink `#2A2738` text; cloud `#F8F6FB` and night `#17151F` backgrounds. Pastels are fills only; accent text and icons use lavender deep `#5A4BC2` (`#CFC6FF` on dark). Full table in `project-scope.md` §7.2.
- Use colour sparingly: neutral screens and white cards; colour only for the main action, line badges and status (e.g. active ticket). No decorative tinted backgrounds.
- Designs live in the Figma file "Loopi mobile app" (core screens, variables, components).
- Use theme tokens, not hard-coded colours in widgets.
- Motion explains change. Respect reduce motion.

## Every feature

- English and Bulgarian strings (ARB files), light and dark themes.
- Loading, empty, error and offline states.
- Tests for the logic. Run `make test` and `make lint` before calling it done.

## Safety

- Never commit `.env`, keys, or anything in `data/`. The timetable feed's license is unconfirmed.
- Payments use the fake provider or Stripe **test** keys only. Never live keys.
- Don't log tokens, one-time codes or locations.
