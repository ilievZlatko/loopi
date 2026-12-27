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
- [x] CI by path: the API and its contract. The iOS one runs only by hand
- [x] README and `CLAUDE.md` for the new layout

**Done when:** the requests are sent, `make test` passes, and the API builds and runs with no ticket code.

### Phase 1: Four cities and live data in the API

What exists works for Varna, by the timetable. Checked against the new concept, and against Sofia's real feeds, on 24 Dec 2026:

| Today | Why it has to change |
|---|---|
| Only buses and trolleybuses are planned and listed. Any other ride counts as a walk | Sofia has 24 tram and 4 metro lines |
| One timetable period for everything | Sofia's feed runs to Dec 2027. In one graph it hides that Varna's and Plovdiv's end on 31 Dec 2026: for 5 January both answer with a walk only |
| Outside the timetable's dates, plans are estimated but stops and lines have no times | From 1 Jan 2027 "Now" would be empty in Varna and Plovdiv. No newer feed was out on 24 Dec |
| Names, line ends and capitals follow Varna's feed | 205 of Sofia's 207 lines would read "from X to X". English names come in a separate table. "НА", "ЗА" and "ДОМ" stay in capitals. Plovdiv and Burgas name a line only "Линия 24", so its ends have to come from its trips. Plovdiv has no line colours or Latin names, and Burgas has Latin names for only some stops |
| Place search covers Varna's area | Four cities |
| Languages are `bg` and `en`, in the database too | Ukrainian and German |
| Rides in a plan have no stop, line or trip ids | The live trip can't follow its bus or open a stop |
| A stop's departures come only as a whole day | "Now", widgets and the Watch need the next few, near the rider |
| Place search takes the rider's position in the address | Our own privacy rule forbids it |
| 120 requests a minute per address | Riders on mobile data can share one address |
| No live data | Sofia's feeds work: all 797 running trips and 364 vehicles matched that day's timetable. Metro isn't in them, so in Sofia it stays "Timetable". Vehicles come without a heading, delays as clock times, alerts as HTML |

Accounts, saved places, photos and mail stay as they are, apart from the languages and the id change below.

**No released app uses `/v1` now, so this phase may still change it.** After the first TestFlight build it only grows.

Each step is one pull request, in this order:

**1. Spike: four cities in one graph.** Measured on 24 Dec 2026 on a Mac, with OpenTripPlanner 2.10

- [x] One graph with the four feeds works, with ids like `sofia:A55`. It builds in under a minute with a 4 GB heap and is 95 MB. Serving uses about 1.2 GB of memory, live data included, and starts in seconds. 5 trips in each city all found sensible rides, metro and tram too, typically in under 0.1 s (about 50 plans a second, 8 at once)
- [x] Sofia's delays change plans: 97% of its bus, tram and trolleybus departures had live times, and 17 of 57 random trips arrived 2 minutes or more earlier or later than by the timetable
- [x] **When the feed stops, OpenTripPlanner keeps the old delays and still calls them live.** An empty feed clears them. So it reads the delays from our API, which hands over an empty feed after 90 seconds without news
- [ ] Do Sofia's trip ids change from one day to the next? The file is made again every night. Until a second day's file is compared, plan to rebuild the graph daily

**2. Cities**

- [x] `cities` module and `GET /cities`: names in four languages, area, centre, timetable dates, live or not, data credit
- [x] Ids start with the city (`varna:…`); a migration renames saved lines and stops from `1:…`
- [x] `city` for lines, stops and place search. A plan uses its city's own timetable dates, and says so when A and B are in different cities
- [x] `make data` and `make feed` for four cities

**3. Lines and names**

- [x] Metro and tram everywhere. A kind of ride we don't know is `other`, never a walk
- [x] Name rules for each city: line ends, capitals, English names, our own Latin spelling where a feed has none, a colour where it has none. Ukrainian gets the Bulgarian names, German the Latin ones. Checked on every name in the four feeds
- [x] Line ends come from the stops, not the long name, except in Varna: Sofia's long names often tell other stops (M2 is "Бизнес парк - Витоша" there, and runs Витоша - Обеля)
- [x] Stops that no line calls at are left out: 1,142 of Sofia's and 46 of Plovdiv's. They showed on the map and had no page
- [x] `uk` and `de` for accounts and the password email; "work" as a saved place
- [ ] A native speaker reads the Ukrainian and German email

**4. What the screens need**

- [x] `POST /departures/nearby`: the nearest stops with their next departures. Stops where every trip ends are left out
- [x] The next departures of one stop, beside the whole day: `GET /stops/{id}/departures/next`. It looks 24 hours ahead, so late in the evening it shows tomorrow's first. Compared with the whole day's list on real data in all four cities, on five dates up to April: the same
- [x] Stop, line and trip ids on every ride in a plan, and trip ids on departures
- [x] After a timetable ends: times from the same weekday, marked with `timetable_estimated`, for stops, lines and vehicles too. On the last evening, tonight's own times and tomorrow's from an earlier week. Varna's and Plovdiv's last week is an ordinary one in their feeds, without Christmas changes
- [x] Place search and naming a point are POST; rate limits that fit shared addresses (600 a minute for each route, 300 for places, 120 for plans; sign-in stays tight)
- [ ] Plovdiv's feed has no Saturday or Sunday trips at all, so on weekends Loopi shows nothing there. Ask for them with the data request, and say "No weekend timetable" in the app until then

**5. Live Sofia**

- [x] `live` module: the `LiveFeed` interface and a GTFS-Realtime adapter for positions, delays and alerts, tested with recorded samples
- [x] An internal address that gives OpenTripPlanner the delays, and an empty feed once they are over 90 seconds old. It took all 685 trips. Each now carries its service day, which Sofia leaves out and buses after midnight need
- [x] `live`, `estimated` or `scheduled` on every time, with the timetable's own time beside it, so the app can say "4 min late". Half of the trips in Sofia's feed have no vehicle, and nearly all of those only repeat the timetable: they stay `scheduled`. At the 40 busiest stops every live and estimated time was the one in the feed
- [x] Real vehicles on a line (`GET /lines/{id}/vehicles`) and near a point (`POST /vehicles/nearby`), `GET /vehicles/{id}`, `GET /alerts` as plain text
- [x] Live is decided per line, not only per city; after 90 seconds without news a time is scheduled again. Tried with Sofia's feed cut off: 88 seconds later nothing was live, in our answers or in OpenTripPlanner, and it came back by itself
- [ ] Compare a few buses with the street: does one arrive when Loopi says?

**6. Keeping it running**

- [x] Timetables renew by themselves: a nightly GitHub job builds the hosted OpenTripPlanner again. A cut or empty feed stops the build, and the version that runs stays
- [x] A city whose timetable has ended keeps its estimated times. A rebuild would have dropped Varna and Plovdiv in January
- [x] Alarms for a silent live feed, live trips we can't match, an old or ending timetable, and OpenTripPlanner that doesn't answer (`tech-stack.md` §5.3)
- [ ] Switch both on for Railway and see one night's renewal work: the token and the alarm address (`deploy/railway.md`, steps 3 and 5)
- [ ] Hosting: 2 GB for OpenTripPlanner with a 1 GB heap, on Railway. The image and the guide have it

**When permission arrives:** an adapter each for Varna, Burgas and Plovdiv.

**Later phases:** saved trips on an account (phase 3), trip subscriptions and pushes to Apple (phase 5).

**Done when:** all four cities answer nearby departures and plans, Sofia's are live, and stopping a feed turns its times back to scheduled within 90 seconds.

### Phase 2: Design and the SwiftUI shell

- [x] Figma, in the Aura style chosen on 24 Dec 2026: every iPhone screen with sign-in, the Live Activity's states and the Watch, with iPhone Duo, Android and Wear OS. Light and dark, some screens in Bulgarian, Ukrainian and German
- [x] The design system and `design/tokens.json`
- [x] Xcode project with the iPhone app and `LoopiKit`, as a moon project; its macOS CI job runs only by hand, because GitHub had no free Mac; Swift client generated from `openapi.json`. Its one screen lists the cities from the API, in four languages; the tabs take its place
- [x] Tokens, Manrope, Phosphor and the basic components, checked in greyscale and at 200% text
- [x] The dock with its four tabs, the profile circle, settings, four languages, city choice. In Settings: the data credits, and the licences of Manrope, Nunito, Phosphor and Apple's OpenAPI packages. Now and Lines only say they aren't ready yet
  - [ ] On a real iPhone: "Language" in Settings opens Loopi's own page in iOS Settings. In the simulator it stopped at the front page, though iOS got the right address
  - Settings gets its other rows when they do something: time format when riders ask for one other than the phone's, notifications and privacy with the alerts, account and Loopi Plus with theirs. Picking the city from the location comes with the Welcome screen
- [x] `TransitMap` with Loopi's style, light and night, in the four cities. Its names are in the rider's language where OpenStreetMap has them. Without internet the map fills in by itself later; when the tile server has trouble, the rider can try again. Stops, buses, the rider's position and "Where to?" come in phase 3

**Done when:** the app runs on your iPhone with the four tabs and the map of each city.

### Phase 3: Now, map, stops and lines

Screens #1–4, #11–15, #17–19

- [x] Now, with live and timetable departures: the time line, the stops around the rider, their position, and every state (loading, offline, timetable only, ended timetable, nothing leaving, no location, another city, outside the cities). Very large text and low screens get a plain list
  - Waiting for what they open: "Catch the 17" (phase 5), "Wake me" (with the notifications)
  - [ ] On a real iPhone, outdoors: the nearest stop is the right one, and it changes on the way
- [x] The map with stops, live buses and the rider's position. A tap on a bus shows its line and next stop, a tap on a stop what leaves there next. The button at the bottom goes to the rider. Still to check on a real iPhone: that it stays smooth with 200 vehicles
- [x] Stop, vehicle and line screens; vehicles gliding on the map. Following a bus shows its way, the rider's stop and the ride bar; a line shows its stops with their next two times and where its vehicles are
  - Waiting for what they open: "Catch this bus" (phase 5)
- [x] The Lines tab with search, and any day's timetable of a line and of a stop. Plovdiv's feed has no weekend trips, so there the app says that the timetable has no times, not that nothing runs
- [x] Alerts: the bell on Now and Lines, the city's notices with their lines, each in full on a page of its own, and a note on the page of a line it names. Only Sofia shares them, in Bulgarian and English; in the other cities the app says that it has no data, not that all is as planned
- [x] Saved stops, lines and places, kept on the phone: a bookmark on a stop, a line and a timetable, the Saved tab, "Yours" first in Lines and "Your lines" first in the alerts. Offline copies of the lists of lines and stops, and of today's and tomorrow's timetables of what is saved
  - A place's minutes are the best journey's from where the rider is. A tap on a place plans the trip there; "Change" edits it
  - Waiting for what they open: saved trips (phase 5), the rider's own iCloud (needs the Apple Developer Program)
- [x] Optional account with email and password: join, log in, forgotten password, name, new password, log out, delete. Saved items follow it to every phone, also when they change offline
  - Waiting: Sign in with Apple needs the Apple Developer Program, Google needs client IDs ([guide](docs/sign-in-providers.md)); a photo picked in the app; the rider's own iCloud
  - [ ] Real emails from the hosted API: without them nobody there can set a new password, and the app says so ([deploy/railway.md](deploy/railway.md), "Not covered yet")
  - [ ] Before release: links to the terms and the privacy page on the first sign-in screen

**Done when:** you can use it for your own daily rides in Varna, and in Sofia a bus on screen matches the one arriving.

### Phase 4: Route planning

Screens #5–8

- [x] From and To, search, pick on map, recent places; for now, for later or to be there by a time
- [x] Route options and details with live delays. Every way as a bar with its walks, rides and waits; the steps one by one, and all of it on the map
- [x] "Get me home": the Home button beside "Where to?" on Now and Map. "Go here" on a stop and a tap on a saved place plan a trip, too
  - Waiting for what they open: "Start trip" and saved trips (phase 5), "Disrupted" on a step (when a city's alerts name their lines reliably)
  - Tried on 26 Dec 2026 with ten trips in each city. Burgas's own file lacks most return trips of several lines (scope, section 2), so some ways back there are poor until we get a better one

**Done when:** 10 hand-picked trips in each city give believable routes, and no route, outside the city and offline are handled.

### Phase 5: Live trip, Dynamic Island and Lock Screen

Screens #9, #10; scope, section 5.1

- [x] Trip engine in Swift, passing the saved test cases; simulated trip
- [x] Location with the phone locked; weak GPS, off route, missed ride
- [x] Live Activity: compact, minimal, expanded, Lock Screen and the small Watch layout
- [x] Follow a single vehicle
- [ ] Server updates through Apple's push service when the app isn't running: needs the paid Apple Developer account
- [x] Time to leave, get off next and arrived
- [ ] A real ride with the phone locked, with the battery use measured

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
- [ ] Website (`apps/site`): Apple requires the support and privacy pages, so they must be live before the first review
  - [x] Designs in Figma, page "Website" (24 Dec 2026)
  - [x] Next.js project with a placeholder page, checks and CI
  - [x] Landing, support and privacy pages from the designs, one address per language
  - [ ] Native speakers check the texts: Bulgarian support and privacy, all of Ukrainian and German
  - [ ] App pictures in Ukrainian and German; both show the English ones until then
  - [ ] Terms of use page, needed for the Loopi Plus subscription; not designed yet
  - [ ] Domain, support email, who is responsible for Loopi, a lawyer's check of the privacy text. Fill in `apps/site/src/lib/site.ts`: the pages show "To decide" until then
  - [x] Image and settings for Railway (`deploy/railway.md`, step 4)
  - [x] Online on Railway as a preview (24 Dec 2026)
  - [x] Scroll animations on the landing page
  - [ ] At launch, let search engines in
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
- Check that CI is green before merging: no branch rule enforces it yet.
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
2. Phase 1, step 4: what the screens need. Steps 1 to 3 are done, except comparing two days of Sofia's trip ids and having the Ukrainian and German email read by native speakers.
3. The Xcode project and the SwiftUI shell (phase 2).
