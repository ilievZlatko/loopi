# Loopi: Implementation Plan

Related documents: [project-scope.md](project-scope.md) · [tech-stack.md](tech-stack.md)

Screen numbers (#) refer to section 5 of the scope document.

---

## 1. Approach

- **Vertical slices:** each phase delivers something you can run and show, backend and app together.
- **Contract first:** write the request and response DTOs and the controller signature (they generate `openapi.json` and the app's typed client) before the logic on either side.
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
| 6 | Wallet and QR | 5–7 d | 5 | **M3: Buy and show** |
| 7 | Best ticket and sharing | 6–8 d | 4, 6 | |
| 8 | Live trip tracking | 8–11 d | 4, 6 | **M4: Full journey** |
| 8b | iPhone Duo and Apple Watch | 8–12 d | 6, 8 | |
| 9 | Polish and launch prep | 7–10 d | all | **M5: v1** |
| | **Total** | **64–90 d** | | |

Phase 5 can start before 3 and 4 if you want to work on tickets earlier.

---

## 3. Phases

### Phase 0: Setup

- [x] Set up the Android SDK and an emulator (`Loopi_Pixel`, API 36)
- [x] Docker Compose with PostgreSQL (PostGIS) and Mailpit
- [x] **Stack switch (7 Dec 2026):** Flutter and Go replaced by Expo (React Native), NativeWind, NestJS and Drizzle in a pnpm workspace; the old code was removed
- [x] pnpm workspace: `apps/mobile`, `apps/api`, `packages/api-client`; shared TypeScript, ESLint and Prettier settings
- [x] pnpm scripts and `scripts/dev.sh` for the new stack
- [x] CI: lint, typecheck, test and the generated client check (`.github/workflows/ci.yml`; required before merging to `main`)
- [x] First development build of the app on the iOS simulator and the Android emulator (`expo run:ios`, `expo run:android`)
- [x] Fetch the GTFS feed and OSM extract with a script, into git-ignored `data/` (`pnpm data`; the map is cut to the box around the feed's stops with osmium)
- [x] **Spike (7 Dec 2026):** both load into OpenTripPlanner 2.10.0 (32 lines, graph built in about 5 s); railway station → Golden Sands gives bus 9 in 48 min, Cathedral → VAMO gives bus 18 or 22 in about 18 min. Notes for phase 4: stop names come as "Bulgarian / Latin" with direction hints ("ЗА КК") to clean up, and the feed ends on 2026-12-31

**Done when:** `pnpm services` starts the services, the app's development build runs on iOS and Android, CI is green, and the spike returns a sensible route.

> The spike comes first on purpose. It tests the biggest technical risk before anything depends on it.

### Phase 1: Design system and app shell

Screens: #1, #2, #3, #6 (layout only), tab shell

- [x] Colour, type, spacing, radius and motion tokens from the Figma variables (off-white and white cards, lavender, chartreuse, black calls to action; Inter; light and dark plus the brand screens' theme) as NativeWind theme tokens. Colours, radii, fonts, the brand background, spacing (`space`) and motion (`design/motion.ts`) are in
- [x] Components: buttons, cards, chips, line badge, bottom sheet, skeleton, empty and error states (`src/design/components`; sheets are native route sheets, plus the route sheet on the map)
- [x] Bus logo, splash with the brand gradient and street pattern, splash animation
- [x] App icon: the black bus on chartreuse (iOS and Android adaptive, with a monochrome layer)
- [x] Expo Router tab shell: **Plan · Tickets · Schedule · Settings** (scope, section 4)
- [x] The map-first Plan home: the A and B card across the top (the account moved to a Profile tab on 8 Dec 2026), Locate me, and Varna without location permission. Saved place chips come with saved places (phase 2), place search with phase 4
- [x] English and Bulgarian localisation wired in
- [x] Reduce motion support and haptics helper (`useReduceMotion`, `design/haptics.ts`)
- [x] Map on the Plan home with MapLibre React Native, OpenFreeMap tiles (Positron, Dark) and attribution; the rider's location only after they allow it (`expo-location`, asked when the map first opens)
- [x] Debug-only component gallery (Settings → Developer, in development builds)

**Done when:** you can click through onboarding to a themed map home in both languages and themes.

### Phase 2: Backend base and accounts

Screens: #4, #5, #25, #26, #28

- [x] Service skeleton: config, logging, health check, error format
- [x] Drizzle schema and migrations (run at start-up); OpenAPI document generated from the NestJS controllers, typed client generated from it
- [x] Email and password sign-in (replaced emailed codes), tokens, refresh and logout
- [x] "Forgot password?": a 6-digit code by email (Mailpit in development), then a new password
- [x] Sign in and Create account as two separate screens on the green gradient, from the designs
- [x] Guest mode: "Continue as guest" lasts one launch; with no session (first launch, sign-out, expired session) the app opens on sign-in
- [x] "Sign in when needed" prompts at checkout, claim and save (with those features): a short sheet with the reason, Sign in and Not now for buying (shop and route) and favourites; claim keeps its own card; saving places is only reachable when signed in
- [x] Profile (name, sign out), settings, account deletion (`PATCH, DELETE /me`; orders stay as anonymous payment records)
- [x] Saved places: Home, School, Gym and the rider's own, as chips on Plan and in place search (`/me/places`)
- [x] Settings: time format (24-hour or 12-hour AM/PM), used by every time in the app; Ukrainian and German, with `locales/uk.json` and `de.json` kept in step by the locale test
- [x] Profile photo: pick from camera or gallery, resize on the phone, `PUT /me/photo`; initials until there is one
- [x] Google and Apple fill in the new account's name and, from Google, the photo: on the first sign-in with a provider, the account gets the name (Apple's comes from the app, only that once) and Google's photo when it has none; a name or photo the rider set is never replaced. The photo is fetched only from Google's photo host (`*.googleusercontent.com`, https, no redirects, at most 512 KB, JPEG or PNG), behind `ProfilePhotos`; one that fails is skipped
- [ ] Seed command: test rider
- [x] Google and Apple sign-in, off until configured ([setup](docs/sign-in-providers.md))

**Done when:** a new user creates an account with an email and a password, stays signed in after restart and can delete the account.

### Phase 3: Transit data, lines and stops

Screens: #6, #13, #14, #14b, #15

- [ ] GTFS importer: validate, load into a new feed version, switch over in one step. Done for now: `pnpm feed` downloads a newer feed when the source has one, checks it has stops, trips and times, rebuilds the OpenTripPlanner graph and restarts it; `pnpm data`, `pnpm dev` and the API's log warn from two weeks before the feed ends. The feed comes from the operator through Bulgaria's national access point (sipbg.gov.bg), mirrored by the Mobility Database; as of 12 Dec 2026 neither has one past 31 Dec 2026
- [x] **Date fallback:** outside the feed's dates the planner plans on the same weekday and local time in the feed's nearest week, moves the times back and says so (`timetable_estimated`). Checking for a newer feed is `pnpm feed`
- [x] Endpoints for lines, stops, departures: `GET /v1/lines`, `GET /v1/lines/{id}` (both directions, stops, minutes from the first stop, frequency, first and last bus for a day), `GET /v1/stops/{id}/departures`. They read the timetable from OpenTripPlanner; a line's two directions are worked out from its patterns, since the feed has no direction ids
- [x] Scheduled vehicle positions, interpolated along shapes
- [x] Line picker (13), line schedule with calendar day tiles for the next 7 days (14), whole-day stop timetable (14b), stop sheet from a map pin (15)
- [x] The calendar for any date (a month sheet after the day tiles, on the line and stop timetables) and stop search in the Schedule search (a Stops section; a stop opens on the map with its departures)
- [x] "Show on map" for a line: the direction's shape from the timetable in the line's colour, its stops as rings that open their sheet, fitted in view under a card with the line and a close button
- [x] Scheduled vehicle markers on that map (`GET /lines/{id}/vehicles`): where each running trip should be by the timetable, along the street between the stops it is due to leave and reach, refreshed every 15 s, as chartreuse discs with an arrow turned to each bus's heading; the card says how many run, "by the timetable", since they aren't live
- [x] Favourites and offline cache: favourite lines and stops (`/me/favourites`), a star on 14 and 15, "Favourites" on top of 13 with each stop's next departures; the last list stays on the phone. Stops, lines, line timetables and stop departures are kept on the phone for a week (TanStack Query persisted to AsyncStorage, `core/api/offline-cache.ts`; nothing about the rider), so 13, 14, 15 and the map's stops open offline with a "Saved timetable · from 14:05" note. Days not opened before aren't saved

**Done when:** all lines in the feed can be browsed, a stop shows correct next departures against the timetable, and the list opens offline.

### Phase 4: Journey planning

Screens: #7, #8, #9, #10, #29

- [x] Add OpenTripPlanner to Docker Compose with a graph build script (`pnpm routing:build`, `pnpm routing`)
- [x] Planner module: `POST /v1/journeys/plan` calls OpenTripPlanner and returns our own journey format: Best first (scope 6.3), stop names in the rider's language, line colours, leg paths, later departures
- [x] Place search and reverse lookup through Photon (`/v1/places/search`, `/v1/places/reverse`), inside the Varna area, cached a day, 4 calls a second, points rounded first. Stops come from our own database with phase 3
- [x] A and B fields over the full-screen map, A set to current location, place search (screen 7) with recent places kept on the phone, and pick on map (screen 8). Saved places come with accounts' saved places
- [x] Route options list with the Best route first (scope, section 6.3), sorting and time choice: a sheet over the map that rests small, half or full height (full when a route opens), each card with its best ticket's price or "You're covered", every route on the map, later departures; loading, no route, offline and outside-the-area states
- [x] Route details with timeline and animated polyline: the selected route draws along the map (still with reduce motion)
- [x] Attributions: Map and data sources (part of screen 29), from Settings. Common questions, terms and privacy wait for their texts

**Done when:** 10 hand-picked Varna trips give believable routes, and "no route", "outside area" and offline cases are handled.

### Phase 5: Tickets and checkout

Screens: #16, #17, #18, #19, #24, #27

- [x] Ticket products seeded with placeholder prices
- [x] Orders with idempotency; `fake` payment provider with success and decline
- [x] Group purchase (1–8), personal passes limited to 1
- [x] Shop, options, checkout and success (one modal with three steps), My tickets with activation, and the ticket card in route details (best ticket, riders stepper, Buy)
- [x] History and receipts (#24): purchases by month with totals, the receipt with order number, "Email the receipt" (in the account's language, marked as a test payment) and "See these tickets"
- [x] Payment methods (#27): until launch, the provider's two test cards; the rider picks the default, which checkout starts with. Adding a card waits for a real provider
- [x] Success animation: the chartreuse check settles in (0.85 to 1 scale, 420 ms ease-out) with eight confetti dots that burst out and stay, then the ticket row rises in; with reduce motion, fades only (`features/tickets/SuccessBurst.tsx`)
- [ ] Optional: Stripe test mode

**Done when:** every ticket type can be bought, a double tap or retry never charges twice, and declined payments recover cleanly.

### Phase 6: Wallet and QR

Screens: #20, #21

- [ ] Ticket lifecycle and activation. Done: one ticket at a time for the rider's own ride (scope, section 6.1); more only for companions (`for_companion`, refused with `ticket_already_active` otherwise); "Activate now" while one runs keeps the new tickets ready
- [x] Device keys, server signing, credentials
- [x] QR frame format with shared test vectors for the API and the app
- [x] Wallet tabs, active ticket with rotating QR, countdown ring, brightness boost
- [x] Active ticket pill across tabs
- [ ] Active ticket Live Activity (Dynamic Island and Lock Screen; scope, section 5.7) with the `live_activities` plugin and a SwiftUI widget extension
- [x] Command-line QR verifier for development, and a written QR format and key endpoint for the operator's checking tools
- [x] Expiry notifications: a local notification 5 minutes before an active ticket ends (a day before for week and month), the rider's own or a companion's; kept in step with the tickets, so a shared or ended ticket's warning is cancelled; a Ticket ending switch in Settings

**Done when:** in airplane mode a ticket still displays and the verifier, also offline, accepts a frame read from the screen. A stale screenshot and an expired ticket are rejected with the right reason.

### Phase 7: Best ticket and sharing

Screens: #10 (ticket card), #22, #23

- [x] Recommendation engine (scope, section 6.4) with table-driven tests for every example: `features/tickets/recommend.ts`, in the app so it works offline. It splits a day's rides into runs, one ticket per run, and picks the cheapest set (then fewer tickets, then longer validity), with the reason: too short, or the saving over a ticket per ride or one for everything
- [x] Best ticket card with reason and saving; "Coming back today?": the card says when a cheaper ticket is too short, and "Coming back today?" compares a ticket each way with a day ticket and shows the saving (the way-back ticket is bought later, since tickets bought together start together). The pass tip (rule 5): when the rider's own single tickets in the last 30 or 7 days, with this one, cost more than a month or week pass, a quiet note says so with a link to the pass; purchases for several riders don't count
- [x] Buy ticket straight from a route option: a Buy button with the price on each route card, for one rider, starting the trip once paid
- [x] "You're covered" state and pass tip: "You're covered" on route cards and in route details (Start trip, Show ticket, or buy for someone else); the pass tip on the best ticket card
- [x] Transfers: create, claim, revoke, expire (one code can carry several tickets of a group; codes last 24 hours)
- [x] Group QR that shrinks correctly after tickets are sent
- [x] Claim by QR, short code and deep link: short code, `loopi://claim/CODE` link, and an in-app scanner in the claim sheet (expo-camera, QR only, no microphone). A scan opens only a Loopi claim link or a bare code, never one picked out of other text; anything else says "That QR code isn't a Loopi ticket" and keeps scanning. Without camera access it asks once, then points to Settings; typing the code always works

> Without a public domain, tappable links are unreliable in chat apps. The claim QR and short code are the main paths until a domain exists.

**Done when:** buying 3, sending 1 and activating the rest leaves two accounts with correct tickets, and a claim can't be used twice, even with simultaneous requests.

### Phase 8: Live trip tracking

Screens: #11, #12

- [ ] Trip state machine: walk, wait, ride, walk, arrived. Done: the trip starts on buying (or Start trip), the current step comes from the timetable, it ends a minute after arrival
- [x] Match position to the route shape; next stop and progress: progress snaps to the route within 150 m and falls back to the timetable (marked "estimated"); the map greys the travelled part; the card names the next stop
- [x] Foreground and background location on both platforms (`expo-task-manager`; asks for "Always" when a trip starts, falls back to the timetable without it)
- [x] Alerts: bus due, get off next, arrived: local notifications scheduled by the timetable, sooner by position, each once; a Trip alerts switch in Settings
- [x] "Did you get on?" with I'm on board and I missed it; a missed ride plans again from the stop, least waiting and walking first, the same line's next bus tagged
- [x] Waiting time at stops in route details and on route cards
- [x] Off route re-planning, weak GPS estimate: over 150 m from the route for a minute (by a usable fix, from departure, never in a simulation) shows a card with New route (from here, to the same B, easiest ways first) and Keep going; a fix weaker than 75 m or older than 30 s doesn't place the rider, so progress goes by the timetable, marked estimated
- [x] **Simulated trip** (developer builds) with 1×, 5× and 20× speed
- [x] Live trip bar and arrival summary (Save route still to come)
- [ ] Live trip Live Activity: next stop, progress, "Get off next" alert; push updates if needed when the app is suspended

**Done when:** recorded location tracks replay correctly in tests, a simulated trip completes with a transfer, and one real walk test works with the screen locked. Anything that can only be confirmed by riding in Varna is listed in the README as untested.

### Phase 8b: iPhone Duo and Apple Watch

Screens: Duo layouts (scope, section 7.2), W1–W6

- [ ] Two-pane layout for the iPhone Duo inner screen: tab rail, list on the left, map or detail on the right, nothing on the fold. Done so far: the split (`features/shell/panes.ts`), the rail low on the right, Plan with its own map pane, the other tabs in the column, screens opened from the column (line and stop schedules, Checkout, Share, Claim, Profile edit, Saved places, place search) in the right panel (`PanelLayout`), sign in and create account in two halves
- [ ] Reflow checks on the closed outer screen (466 × 678)
- [ ] watchOS target with SwiftUI screens W1–W6 and WatchConnectivity
- [ ] Watch device key and a second ticket credential for the watch
- [ ] Complications and Smart Stack widget (WidgetKit)

**Done when:** every phone screen works on both Duo screens without anything tappable on the fold, and the watch shows the active ticket and its QR with the phone switched off.

### Phase 9: Polish and launch prep

- [ ] Animation pass against the motion table
- [ ] Performance profiling on a mid-range Android phone
- [ ] Accessibility pass: screen reader, large text, contrast. Done in code: every text colour pair is 4.5:1 or more in both themes (a test checks the tokens; the light danger red is now #BE2F25); every control has a role and a name; text grows with the phone's text size up to 2× (`MAX_FONT_SCALE`) and buttons, chips and the segmented switch grow with it; small targets reach 44 points. Left: a VoiceOver and TalkBack run through the main flows, and large text checked on screen
- [ ] Review all Bulgarian text with a native reader
- [ ] Security checklist
- [ ] End-to-end test of the success story
- [x] README with setup, architecture picture and screenshots
- [ ] Terms of use, privacy policy, store listings
- [x] Hosted test server: the API in a Docker image on Railway with the PostGIS database, and OpenTripPlanner with Varna's graph built into its image (`deploy/railway.md`, `deploy/otp/`). Photon and email there are still to do
- [x] App updates over the air: release builds take app changes merged into `main` through EAS Update, published by CI (`deploy/eas-update.md`)
- [ ] Launch checklist (scope, section 10, "Before launch"): operator agreement, feed permission, live payments, hosting. Until it's done, test-mode payments are labelled in checkout

**Done when:** every item in scope section 12 is true on a clean checkout.

---

## 4. Definition of done (every feature)

- Works on iOS and Android.
- English and Bulgarian, in the light look.
- Loading, empty, error and offline states.
- Tests for the logic, passing in CI.
- API contract updated.
- No new warnings from analysis or lint.

## 5. Workflow

- `main` stays runnable; one short branch per task.
- Small commits with clear messages.
- Each phase ends with a tag and a short note on what works.

## 6. Commands

The full list is in `CLAUDE.md`. Still to come:

| Command | Does |
|---|---|
| `pnpm import` | Import the GTFS feed into our database (phase 3) |
| `pnpm seed` | A test rider and sample data |

## 7. If time runs short

Cut in this order, from first to drop:

1. Stripe test mode
2. Google and Apple sign-in
3. Scheduled vehicle markers
4. Rive animations (keep simple Reanimated ones)
5. Pass saving tips and ride stats

**Never cut:** route planning, buying, offline QR, live trip. They make the story.

## 8. Next

1. Development builds work on the iOS simulator and the Android emulator (the map needs one; Expo Go can't run it). `pnpm android` finds the SDK in `~/Library/Android/sdk` by itself; plain Gradle (`./gradlew assembleDebug`) needs `ANDROID_HOME` set to it. After changing `app.json` (icon, splash), run `npx expo prebuild` or `pnpm ios` / `pnpm android` again so the native projects pick it up. If an Android build stops halfway, the next one can fail in prefab (`configureCMakeDebug`); delete `apps/mobile/android/app/.cxx` and `app/build` and build again. On an iPhone: add your Apple ID in Xcode → Settings → Accounts (a free one works), turn on Developer Mode on the phone, then `pnpm ios --device`; free installs expire after 7 days. If `pod install` fails with a Unicode error, set `LANG=en_US.UTF-8`.
2. Phase 4 is done apart from saved places (they come with accounts' saved places).
3. The location permission screen (#3) before the map.
4. Components: cards, chips, line badge, bottom sheet, skeleton.
