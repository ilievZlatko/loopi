# Loopi: Implementation Plan

Related documents: [project-scope.md](project-scope.md) · [tech-stack.md](tech-stack.md)

Screen numbers (#, W) refer to sections 4 and 5 of the scope. The plan for the ticket app, finished up to 13 Dec 2026, is in the git history.

---

## 1. Approach

- **iPhone and Apple Watch first, Android second.** One platform is finished and released before the next starts.
- **All four cities from the first working version.** Every phase is checked in Sofia, Plovdiv, Varna and Burgas.
- **Riskiest things first:** permission for the data, four cities in one routing graph, and the Live Activity staying up to date with the phone locked.
- **Vertical slices:** each phase ends with something you can use on your own phone.
- **Contract first:** the API's DTOs and controller come first; they generate `openapi.json` and the Swift client.

## 2. Roadmap

| Phase | Name | Size | Needs | Milestone |
|---|---|---|---|---|
| 0 | Permissions, clean-up and new repo layout | M | | |
| 1 | Four cities and live data in the API | L | 0 | **M1: One API, four cities** |
| 2 | Design and the SwiftUI shell | M | 0 | |
| 3 | Now, map, stops and lines | L | 1, 2 | **M2: Useful every day** |
| 4 | Route planning | M | 3 | |
| 5 | Live trip, Dynamic Island and Lock Screen | L | 4 | **M3: Ride with the phone locked** |
| 6 | Apple Watch and widgets | L | 5 | **M4: On the wrist** |
| 7 | Loopi Plus, polish and launch | L | 6 | **M5: On the App Store** |
| 8 | Android phones | XL | 7 | **M6: On Google Play** |
| 9 | Wear OS | M | 8 | |
| 10 | More cities | per city | 7 | |

Phases 1 and 2 don't depend on each other.

---

## 3. Phases

### Phase 0: Permissions, clean-up and new repo layout

**Data permissions** (start now; the answers take the longest). The letters are ready to send in [docs/data-requests](docs/data-requests/README.md)

- [ ] Varna: ask the municipality, OP TASRUD and Gradski Transport for the live feed, its terms and the 2027 timetable. Name the approved information requests of March, November and December 2026
- [ ] Burgas: ask Burgasbus for live access and terms
- [ ] Plovdiv: ask the municipality's transport control unit whether it can share live positions
- [ ] Sofia: ask the Urban Mobility Centre to confirm the licence, commercial use included
- [ ] Ministry of Transport: terms of the national access point's feeds
- [ ] Join the Apple Developer Program

**Clean-up**

- [x] Tag the last ticket app as `expo-app-final`, then remove `apps/mobile`, `packages/api-client`, EAS Update and its CI jobs
- [x] Remove `sales`, `tickets` and `signing` from the API, with a migration that drops their tables, and `docs/ticket-qr*`
- [x] Before removing: save the trip logic's test cases as `contracts/fixtures/`

**Layout** (tech stack, section 2)

- [x] `contracts/`, `design/`, the `Makefile` and moon; pnpm workspace narrowed to the API
- [x] CI by path: the API and its contract. The iOS workflow comes with the Xcode project (phase 2)
- [x] README and `CLAUDE.md` for the new layout

**Done when:** the requests are sent, `make test` passes, and the API builds and runs with no ticket code.

### Phase 1: Four cities and live data in the API

- [ ] **Spike:** one OpenTripPlanner graph with Sofia, Plovdiv, Varna and Burgas. Measure build time and memory, and try 5 known trips in each city
- [ ] **Spike:** Sofia's live feeds in OpenTripPlanner: do trip ids match the timetable, and do delays change a plan?
- [ ] `cities` module and `GET /cities`; the city in every line, stop and place
- [ ] Names, directions and line types for each feed (Varna's clean-up rules don't fit the others; add metro and tram)
- [ ] `live` module: `LiveFeed` interface, GTFS-Realtime adapter, positions, delays, alerts, `live`/`estimated`/`scheduled` on every time
- [ ] `POST /departures/nearby`, `GET /vehicles/{id}`, `GET /alerts`
- [ ] Feed renewal and the feed-age alarm for every city
- [ ] An adapter for Varna, Burgas and Plovdiv as each permission arrives

**Done when:** all four cities answer nearby departures and plans, Sofia's are live, and stopping a feed turns its times back to scheduled within 90 seconds.

### Phase 2: Design and the SwiftUI shell

- [x] Figma, in the Aura style chosen on 24 Dec 2026: every iPhone screen with sign-in, the Live Activity's states and the Watch, with iPhone Duo, Android and Wear OS. Light and dark, some screens in Bulgarian, Ukrainian and German
- [x] The design system and `design/tokens.json`
- [ ] Xcode project with the iPhone app and `LoopiKit`, as a moon project with its own CI job on macOS; Swift client generated from `openapi.json`
- [ ] Tokens, Manrope, Phosphor and the basic components, checked in greyscale and at 200% text
- [ ] The dock with its four tabs, settings, four languages, city choice
- [ ] `TransitMap` with Loopi's style, light and night

**Done when:** the app runs on your iPhone with the four tabs and the map of each city.

### Phase 3: Now, map, stops and lines

Screens #1–4, #11–15, #17–19

- [ ] Now, with live and timetable departures; the map with live buses
- [ ] Stop, vehicle and line screens; vehicles gliding on the map
- [ ] Any day's timetable; alerts
- [ ] Saved stops, lines and places; offline copies
- [ ] Optional account: join, log in, forgotten password, account and delete; saved items follow it. Sign in with Apple needs the Apple Developer Program, Google needs client IDs ([guide](docs/sign-in-providers.md))

**Done when:** you can use it for your own daily rides in Varna, and in Sofia a bus on screen matches the one arriving.

### Phase 4: Route planning

Screens #5–8

- [ ] From and To, search, pick on map, recent trips
- [ ] Route options and details with live delays
- [ ] "Get me home"

**Done when:** 10 hand-picked trips in each city give believable routes, and no route, outside the city and offline are handled.

### Phase 5: Live trip, Dynamic Island and Lock Screen

Screens #9, #10; scope, section 5.1

- [ ] Trip engine in Swift, passing the saved test cases; simulated trip
- [ ] Location with the phone locked; weak GPS, off route, missed ride
- [ ] Live Activity: compact, minimal, expanded, Lock Screen and the small Watch layout
- [ ] Follow a single vehicle
- [ ] Server updates through Apple's push service when the app isn't running
- [ ] Time to leave, get off next and arrived

**Done when:** on a real ride with the phone locked and another app open, the Dynamic Island shows the right step the whole way, the get-off alert comes in time, and battery use is measured.

### Phase 6: Apple Watch and widgets

Screens W1–W6; scope, section 5.3

- [ ] Watch app: Nearby, Get me home, live trip, get off, map
- [ ] Phone and Watch in step; the Watch on its own over the network
- [ ] **Decide after a real test:** tracking a trip with the Watch's own GPS
- [ ] Complications, Smart Stack, iPhone widgets

**Done when:** you ride a whole trip in Varna looking only at the Watch.

### Phase 7: Loopi Plus, polish and launch

- [ ] Decide what is free and what is Plus (scope, section 7); StoreKit, restore, manage
- [ ] VoiceOver, large text, reduce motion, iPhone Duo layouts
- [ ] Hosting for four cities, monitoring, load test, a mail service for password codes
- [ ] Privacy policy, terms, data credits; App Store listing
- [ ] TestFlight with riders in all four cities
- [ ] Everything in scope, section 10

**Done when:** Loopi is on the App Store.

### Phase 8: Android phones

- [ ] Check the Android designs against the finished iPhone app; Gradle project in `apps/android`; Kotlin client and tokens
- [ ] The iPhone app's features, with a Live Update notification for the trip and home screen widgets
- [ ] Google Play subscription, test track and release

### Phase 9: Wear OS

- [ ] Watch app, tile and complications, matching W1–W6

### Phase 10: More cities

For each: permission, feeds, names, 10 test trips, a real ride, data credit. Timetables are already listed for Stara Zagora, Pleven, Sliven, Dobrich, Blagoevgrad, Veliko Tarnovo, Yambol and Kazanlak.

---

## 4. Definition of done (every feature)

- Works in all four cities, with and without live data.
- Four languages, light and dark.
- Loading, empty, error, offline and stale states.
- VoiceOver names, text to 200%, readable in greyscale.
- Tests for the logic, passing in CI; contract and generated code in step.

## 5. Workflow

- `main` stays runnable; one short branch per task; small commits.
- Check that CI is green before merging: a private repository on GitHub's free plan doesn't enforce it.
- Each milestone is tagged.

## 6. If time runs short

Cut in this order, first to drop first:

1. Themes and app icons
2. Tracking with the Watch's own GPS
3. Following a single vehicle
4. Saved routes

**Never cut:** the four cities, live departures, the live trip, the Dynamic Island, the Apple Watch app.

## 7. Next

1. Send the data requests, Varna's first.
2. The two spikes in phase 1. They decide hosting costs and how live planning works.
3. The Xcode project and the SwiftUI shell (phase 2).
