# Loopi: Implementation Plan

Related documents: [project-scope.md](project-scope.md) · [tech-stack.md](tech-stack.md)

Screen numbers (#) refer to section 5 of the scope document.

---

## 1. Approach

- **Vertical slices:** each phase delivers something you can run and show, backend and app together.
- **Contract first:** update `openapi.yaml` before writing either side of an endpoint.
- **Quality as you go:** both languages, both themes, empty and error states belong to the feature, not to a final cleanup.
- **Estimates** are rough working days for one developer and should be revised after Phase 2.

## 2. Roadmap

| Phase | Name | Estimate | Depends on | Milestone |
|---|---|---|---|---|
| 0 | Setup | 2–3 d | | |
| 1 | Design system and app shell | 4–6 d | 0 | |
| 2 | Backend base and accounts | 5–7 d | 1 | |
| 3 | Transit data, lines and stops | 6–8 d | 2 | **M1: Browse Varna** |
| 4 | Journey planning | 7–10 d | 3 | **M2: Plan a route** |
| 5 | Tickets and checkout | 6–8 d | 2 | |
| 6 | Wallet, QR and inspector | 6–8 d | 5 | **M3: Buy, show, check** |
| 7 | Best ticket and sharing | 6–8 d | 4, 6 | |
| 8 | Live trip tracking | 8–11 d | 4, 6 | **M4: Full journey** |
| 9 | Polish and portfolio | 7–10 d | all | **M5: v1** |
| | **Total** | **57–79 d** | | |

Phase 5 can start before 3 and 4 if you want to work on tickets earlier.

---

## 3. Phases

### Phase 0: Setup

- [x] Upgrade Flutter and Go
- [x] Set up the Android SDK and an emulator (`Loopi_Pixel`, API 36)
- [ ] Update CocoaPods (see tech stack, section 12)
- [x] Create the monorepo layout, `README`, `CLAUDE.md`, `Makefile`, `.gitignore`, `.env.example`
- [x] Create the Flutter app and Go module
- [ ] Docker Compose with PostgreSQL and Mailpit (file written, not yet started)
- [x] CI: lint, test and build for both sides (`.github/workflows/ci.yml`; required before merging to `main`)
- [x] `make dev`: API plus the app on the iOS simulator and Android emulator
- [ ] Fetch the GTFS feed and OSM extract with a script, into git-ignored `data/`
- [ ] **Spike:** load both into OpenTripPlanner and get one real Varna route

**Done when:** `make up` starts the services, the empty app runs on iOS and Android, CI is green, and the spike returns a sensible route.

> The spike comes first on purpose. It tests the biggest technical risk before anything depends on it.

### Phase 1: Design system and app shell

Screens: #1, #2, #3, #6 (layout only), tab shell

- [ ] Colour, type, spacing, radius and motion tokens; light and dark themes
- [ ] Components: buttons, cards, chips, line badge, bottom sheet, skeleton, empty and error states
- [ ] Logo, app icon, splash animation
- [x] `go_router` tab shell with four tabs
- [x] English and Bulgarian localisation wired in
- [ ] Reduce motion support and haptics helper
- [ ] Map on the home screen with OpenFreeMap and attribution. Until `maplibre_gl` is added, home draws a placeholder sketch of central Varna with labelled sample departures, and `geolocator` finds the rider only when they tap "My location"
- [ ] Debug-only component gallery

**Done when:** you can click through onboarding to a themed map home in both languages and themes.

### Phase 2: Backend base and accounts

Screens: #4, #5, #25, #26, #28

- [x] Service skeleton: config, logging, health check, error format
- [x] Migrations, `sqlc`, `oapi-codegen`
- [x] Email and password sign-in (replaced emailed codes), tokens, refresh and logout
- [x] Guest mode: "Continue as guest" lasts one launch; with no session (first launch, sign-out, expired session) the app opens on sign-in
- [ ] "Sign in when needed" prompts at checkout, claim and save (with those features)
- [ ] Profile, saved places, settings, account deletion
- [ ] Seed command: demo rider, demo inspector
- [x] Google and Apple sign-in, off until configured ([setup](docs/sign-in-providers.md))

**Done when:** a new user creates an account with an email and a password, stays signed in after restart and can delete the account.

### Phase 3: Transit data, lines and stops

Screens: #6, #13, #14, #15

- [ ] GTFS importer: validate, load into a new feed version, switch over in one step
- [ ] **Date fallback:** the current feed ends 2026-12-31; check for a newer one, otherwise map today to a matching weekday inside the feed
- [ ] Endpoints for lines, stops, departures
- [ ] Scheduled vehicle positions, interpolated along shapes
- [ ] Line list, line detail, stop detail, nearby stops on the map
- [ ] Favourites and offline cache

**Done when:** all lines in the feed can be browsed, a stop shows correct next departures against the timetable, and the list opens offline.

### Phase 4: Journey planning

Screens: #7, #8, #9, #10, #29

- [ ] Add OpenTripPlanner to Docker Compose with a graph build script
- [ ] Planner module: call OpenTripPlanner and return our own journey format
- [ ] Place search and reverse lookup through Photon, with cache and rate limit
- [ ] A and B fields, recents, saved places, pick on map
- [ ] Route options with sorting and time choice
- [ ] Route details with timeline and animated polyline
- [ ] Attributions screen

**Done when:** 10 hand-picked Varna trips give believable routes, and "no route", "outside area" and offline cases are handled.

### Phase 5: Tickets and checkout

Screens: #16, #17, #18, #19, #24, #27

- [ ] Ticket products seeded with demo prices
- [ ] Orders with idempotency; `fake` payment provider with success and decline
- [ ] Group purchase (1–8), personal passes limited to 1
- [ ] Shop, options, checkout, success animation, history and receipts
- [ ] Optional: Stripe test mode

**Done when:** every ticket type can be bought, a double tap or retry never charges twice, and declined payments recover cleanly.

### Phase 6: Wallet, QR and inspector

Screens: #20, #21, #30, #31

- [ ] Ticket lifecycle and activation
- [ ] Device keys, server signing, credentials
- [ ] QR frame format with shared Go and Dart test vectors
- [ ] Wallet tabs, active ticket with rotating QR, countdown ring, brightness boost
- [ ] Active ticket pill across tabs
- [ ] Inspector scanner with offline checks and scan sync
- [ ] Expiry notifications

**Done when:** in airplane mode a ticket still displays and a second phone, also offline, accepts it. A stale screenshot and an expired ticket are rejected with the right reason.

### Phase 7: Best ticket and sharing

Screens: #10 (ticket card), #22, #23

- [ ] Recommendation engine (scope, section 6.4) with table-driven tests for every example
- [ ] Best ticket card with reason and saving; "Coming back today?"
- [ ] "You're covered" state and pass tip
- [ ] Transfers: create, claim, revoke, expire
- [ ] Group QR that shrinks correctly after tickets are sent
- [ ] Claim by QR, short code and deep link

> Without a public domain, tappable links are unreliable in chat apps. The claim QR and short code are the main paths until a domain exists.

**Done when:** buying 3, sending 1 and activating the rest leaves two accounts with correct tickets, and a claim can't be used twice, even with simultaneous requests.

### Phase 8: Live trip tracking

Screens: #11, #12

- [ ] Trip state machine: walk, wait, ride, walk, arrived
- [ ] Match position to the route shape; next stop and progress
- [ ] Foreground and background location on both platforms
- [ ] Alerts: bus due, get off next, arrived
- [ ] Off route re-planning, weak GPS estimate, "I'm on board" button
- [ ] **Demo mode** with 1×, 5× and 20× speed
- [ ] Live trip bar and arrival summary

**Done when:** recorded location tracks replay correctly in tests, demo mode completes a trip with a transfer, and one real walk test works with the screen locked. Anything that can only be confirmed by riding in Varna is listed in the README as untested.

### Phase 9: Polish and portfolio

- [ ] Animation pass against the motion table
- [ ] Performance profiling on a mid-range Android phone
- [ ] Accessibility pass: screen reader, large text, contrast
- [ ] Review all Bulgarian text with a native reader
- [ ] Security checklist
- [ ] End-to-end test of the success story
- [ ] README with setup, architecture picture, screenshots and demo video
- [ ] Clear "demo project, tickets not valid" notice

**Done when:** every item in scope section 12 is true on a clean checkout.

---

## 4. Definition of done (every feature)

- Works on iOS and Android.
- English and Bulgarian, light and dark.
- Loading, empty, error and offline states.
- Tests for the logic, passing in CI.
- API contract updated.
- No new warnings from analysis or lint.

## 5. Workflow

- `main` stays runnable; one short branch per task.
- Small commits with clear messages.
- Each phase ends with a tag and a short note on what works.

## 6. Planned commands

| Command | Does |
|---|---|
| `make up` / `make down` | Start or stop local services |
| `make data` | Fetch GTFS and OSM, import, build the routing graph |
| `make migrate` / `make seed` | Prepare the database |
| `make api` | Run the Go API |
| `make app` | Run the Flutter app |
| `make test` / `make lint` | Check everything |

## 7. If time runs short

Cut in this order, from first to drop:

1. Stripe test mode
2. Google and Apple sign-in
3. Scheduled vehicle markers
4. Rive animations (keep simple Flutter ones)
5. Pass saving tips and ride stats

**Never cut:** route planning, buying, offline QR, inspector check, demo trip. They make the story.

## 8. First week

1. Upgrade tools.
2. Create the repository and layout.
3. Run the OpenTripPlanner spike.
4. Build theme tokens and the tab shell.
