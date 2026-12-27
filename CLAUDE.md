# Loopi

*Hop on. Loop in.* Live public transport for Bulgarian cities: what leaves nearby, how to get there, and a live trip in the Dynamic Island, on the Lock Screen and on the Apple Watch. Sofia, Plovdiv, Varna and Burgas at launch.

**The concept changed on 24 Dec 2026** (`project-scope.md`). Loopi has no tickets, payments or QR codes. The apps are native: Swift for iPhone and Apple Watch first, then Kotlin for Android and Wear OS. The NestJS API stays.

**Today the repository holds the API, the website (both online as a preview on Railway since 24 Dec 2026) and the start of the iPhone app.** The old Expo ticket app is the git tag `expo-app-final`; don't bring its code back. The trip engine's test cases, shared by every platform, are in `contracts/fixtures/trip/`.

**Loopi is meant to become a real app.** Don't use a transport operator's name, logo or branding without its written permission, except as the data credit a licence asks for.

## Planning documents

Read the relevant one before starting a feature:

- `project-scope.md`: cities and their data, screens (numbered), rules, design direction, quality targets
- `implementation-plan.md`: phases, tasks, definition of done
- `tech-stack.md`: architecture, repository layout, Swift packages, live data, data model, API outline

If a decision changes, update the affected documents in the same change.

## Layout

One repository for every language: pnpm is only for the API and the website, Xcode and later Gradle projects sit beside it, and moon runs their tasks (`tech-stack.md`, section 2).

```
apps/api/        NestJS API: src/<module>/, drizzle/ (migrations)
apps/site/       Next.js website: landing, support and privacy pages in four languages
apps/ios/        Xcode project: iPhone app, LoopiWidgets (Live Activity), Shared (both compile it), Packages/LoopiKit (shared Swift); later the Watch app
apps/android/    phase 8: Gradle project
contracts/       openapi.json (generated) and fixtures shared by every platform
design/          tokens.json (from Figma), icons/, logo/, map/ (the map style)
deploy/          docker-compose.yml, OpenTripPlanner image, hosting guide
docs/            guides, data request letters
scripts/         shell scripts behind the Makefile
data/            timetable and street data (git-ignored)
```

## Commands

`make` lists them. The Makefile is the front door. Tests, checks and generated files run through **moon** (the user's choice, 24 Dec 2026; settings in `.moon/`, tasks in `moon.yml` and `apps/api/moon.yml`), which skips a task when none of its listed inputs changed. When a task starts to use a new file, add it to that task's `inputs`, or moon will reuse an old result. Force a run with `pnpm moon run api:test --force`. Services and other scripts are called directly.

| Command | Does |
|---|---|
| `make bootstrap` | One-time setup on a fresh checkout (`.env`, install, services, routing and place search data); asks before downloads, skips what's done |
| `make dev` | Everything: PostgreSQL, Mailpit (inbox at http://127.0.0.1:8025), OpenTripPlanner and Photon (when their data is built) and the API, which restarts on change. Starts Docker Desktop if needed |
| `make site` | Only the website, at http://localhost:3000 |
| `make ios` | Opens the iPhone app in Xcode. In the simulator it talks to `make dev` |
| `make services` / `make stop` | Only PostgreSQL and Mailpit / stop every container |
| `make generate` | After changing a controller or DTO: rewrite `contracts/openapi.json` and the Swift client (on a Mac). After changing `design/tokens.json`, `design/icons/` or `design/map/`: rewrite the Swift colours, texts, sizes, icons and map style. CI fails if the contract drifts; for the client run `make check` on a Mac |
| `make migration name=…` | After changing `apps/api/src/database/schema.ts`: write the SQL migration. Migrations run at API start-up |
| `make test` / `make test-api` / `make test-ios` | Tests. Database tests use the Docker PostgreSQL (`make services`); the Swift ones need no simulator |
| `make check` / `make fmt` | ESLint, types, Prettier check, the contract and migrations in step / Prettier |
| `make db-reset` | Delete the local database and start empty (asks first) |
| `make data` | Fetch the four cities' GTFS feeds and the OpenStreetMap extract into `data/otp/`, cut to the cities (needs `brew install osmium-tool`). `scripts/fetch-data.sh --offline` only cuts again, without downloads |
| `make feed` | Look for newer timetable feeds; when there is one, rebuild the routing graph and restart OpenTripPlanner. Sofia's is new every day (22 MB). `make dev` and the API warn two weeks before a city's feed ends. On Railway `.github/workflows/timetables.yml` does this every night |
| `pnpm routing:build` / `pnpm routing` | Build the OpenTripPlanner graph, then run OpenTripPlanner (GraphQL at http://127.0.0.1:8180/otp/gtfs/v1). `pnpm routing:stop` stops it. `pnpm geocoder…` does the same for Photon |

Node is pinned by `.nvmrc`, pnpm by `packageManager` in `package.json`. TypeScript is 6.0 (the Nest CLI and its Swagger plugin need it).

## Library docs

Use the Context7 MCP server (`.mcp.json`) to look up current docs for packages and tools (NestJS, Drizzle, OpenTripPlanner, MapLibre, Swift OpenAPI Generator) instead of relying on memory. For Apple frameworks, read Apple's own documentation.

## Agent skills

- `.claude/skills/swiftui-pro`: for writing and reviewing SwiftUI.
- `.claude/skills/ui-ux-pro-max`: the only design skill for this project (the user's choice, 24 Dec 2026; the Aura designs were made with it). Loopi's own design rules win. `.claude/settings.json` switches `impeccable`, `mobile-taste-skill` and the plugin copy of ui-ux-pro-max off here. Don't use other design skills. Figma's own skills are tools for building in Figma and stay.
- `.claude/skills/emil-design-eng`, `choreograph` and `review-animations` (run by name): Emil Kowalski's (MIT, `EMIL-SKILLS-LICENSE`, from `emilkowalski/skills`), added again on 24 Dec 2026, only for motion on the website. For everything else about design, `ui-ux-pro-max` and Loopi's own rules decide.
- `.claude/skills/nestjs-best-practices`: Kadajett's NestJS rules (MIT, per its `SKILL.md`, from `Kadajett/agent-nestjs-skills`), for writing and reviewing API code. Its TypeORM, microservice and queue rules don't apply; the API notes below win where they differ (Drizzle, `ApiError`, one module per table set).
- `.claude/skills/vercel-react-best-practices`, `next-performance` and `next-bundle-optimizer`: Vercel's own (versions in `skills-lock.json`), only for `apps/site`. Vercel has no separate Next.js best-practices skill any more: that knowledge ships inside Next.js, and `apps/site/AGENTS.md` points to it.
- `.claude/settings.json` turns on Google's official Android plugin (`android-skills@android-skills`, from `android/skills`), for the Android and Wear OS apps in phases 8 and 9.
- The React Native and Expo skills were removed on 24 Dec 2026, and `.claude/settings.json` switches their plugins off for this project. Don't bring them back.

## API notes

- Never edit generated files: `contracts/openapi.json`, `apps/api/drizzle/`. Change the code or the schema and run `make generate` or `make migration name=…`.
- Swagger UI for trying the API is at `/docs` while it runs (`LOOPI_API_DOCS=off` turns it off).
- The OpenAPI document comes from the controllers and DTOs through the `@nestjs/swagger` CLI plugin: DTOs live in `*.dto.ts` files, doc comments become descriptions, the method name is the `operationId`. Document error answers with `@Api…Response({ type: ErrorDto })`.
- Cities are settings in `src/cities/cities.ts`, which any module may read. A line, stop or trip id starts with its city (`varna:1000`); never assume one city, one timetable period or one time zone. Adding a city also needs `scripts/feeds.sh`, `deploy/otp/build-config.json` and `deploy/otp/Dockerfile`.
- A day or moment outside a city's timetable goes through `planDay`, `planParts` or `planTime` (`src/journeys/service-dates.ts`): they take the same weekday of the nearest week, and the answer says so in `timetable_estimated`. Read a city's lines and stops from `CatalogueService`.
- Which journey is best, and in what order, is decided only in `best-journey.ts`. `JourneysService` asks OpenTripPlanner a second time, a day ahead, when the first answer has no good way, and drops walks over 5 km.
- Live data: `src/live` reads the cities' feeds and knows only ids; `src/journeys` adds names and timetable times. Ask `LiveService.stopTime(trip, stop, scheduled)` for a time and its status: `undefined` means passed or cancelled. Never work out a status anywhere else.
- A new city's live source: an adapter that extends `LiveFeed`, provided in `live.module.ts`, tested with a recorded sample in `test/fixtures/live/`, and an updater in `deploy/otp/router-config.json`. That file reads environment variables, and OpenTripPlanner doesn't start when one is missing: give each a default in the Dockerfile and `docker-compose.yml`.
- Alarms for whoever runs Loopi go through `AlarmsService` (`src/alarms`): `raise(key, …)` for as long as a problem lasts, `clear(key, …)` when it's over; it sends one message for each. `DataWatch` (`src/journeys`) checks the timetables, OpenTripPlanner and the live feeds every minute. Never put a rider's data in an alarm.
- `transitServiceStart` in `deploy/otp/build-config.json` keeps a year of past days, so a city whose timetable has ended still has a week to estimate from. `GRAPH_DAYS_BACK` has the same number: the API works out the graph's age from it.
- Tests never read a real feed: use `t.live` (`FakeLiveFeed`), then `LiveService.refresh()`.
- A rider's position comes in a POST body (`PointDto`), never in the address.
- Names from a feed always go through `feedName` (`src/journeys/feed-names.ts`) and colours through `lineColors`. When a feed writes something a new way, add the real name to `feed-names.spec.ts` first.
- Errors are thrown as `ApiError` and always reach the client as `{ "error": { "code", "message" } }`; clients act on the code.
- Each module owns its tables (`src/database/schema.ts` marks which) and is the only one that queries them. Others use its exported service.
- Endpoints that need a rider use `@UseGuards(AccessTokenGuard)` and `@CurrentUser()`; they answer 401 without one.
- What a rider saved goes through `POST /v1/me/saved` only: a phone sends its changes, all or none are made, and it gets everything back. Keep it safe to ask twice. A used refresh token works again only when its answer got lost (`AuthStore.takeBackUnseen`); don't loosen that.
- Every route is rate-limited by a global `ThrottlerGuard` (600 a minute per address and route: on mobile data many riders share one address). Other limits are in `src/common/rate-limits.ts`, set with `@Throttle`; and `@SkipThrottle` only for the health check.
- Injected classes must be value imports (not `import type`): Nest reads them at runtime.
- Time comes from the injected `Clock`; tests use `FakeClock`. Mail goes through `Mailer`; tests use `MemoryMailer`.
- Tests: `*.spec.ts` beside the code; HTTP and database tests in `test/*.e2e.ts` with `createTestApp()`, which migrates a throwaway database.

## Website notes

- `apps/site` is for Apple's required support and privacy pages and the landing page, not a web version of the app. Designs: page "Website" in the Figma file.
- Before writing Next.js code, read the guide for it in `apps/site/node_modules/next/dist/docs/`. `next dev` keeps the marked block in `apps/site/AGENTS.md` up to date: commit its changes, don't edit inside it.
- Tailwind 4. Colours are CSS variables in `src/app/globals.css`, copied from `design/tokens.json` under shadcn/ui's names; components use only those (`bg-primary`, `text-muted-foreground`). Each has both values in `light-dark()`: dark follows the system setting, there is no `.dark` class, and `.night` is dark in both themes. Text sizes are there too (`text-title`, `text-lead`, `text-row`, `text-body`).
- **shadcn/ui** on Base UI (the user's choice, 24 Dec 2026), settings in `components.json`. Add a component only when a page needs it: `pnpm exec shadcn add <name>` in `apps/site`, then give it Aura's shapes (pill buttons, at least 44 px high, a visible focus outline, no motion when reduced) and delete the parts nobody uses. `add` overwrites files we changed: look with `--view` first. Keep its default look, Geist and Lucide out.
- Icons: `@phosphor-icons/react`, and `@phosphor-icons/react/ssr` in server components.
- Fonts come through `next/font`, so a visitor's browser never calls Google.
- Every page lives under `src/app/[lang]/` (`/bg`, `/en`, `/uk`, `/de`); an address without a language redirects to the visitor's (`next.config.ts`). A new page needs its redirect there, too.
- Texts are in `src/i18n/`, one file per language. `en.ts` sets the shape, so a missing translation fails the build. Get them with `getTexts()` in a Server Component; pass only what's needed to a client one.
- Facts the owner still has to decide are `null` in `src/lib/site.ts` and show as a "To decide" note. Never invent them.
- App pictures are in `src/pictures/`, exported from Figma with a transparent background.
- Motion is for the landing page; support and privacy stay still. It's plain CSS in `globals.css`: `arrive` when the page opens, `reveal` when scrolled to (`src/components/reveal-on-scroll.tsx` hides only what is still below the screen, so everything shows without JavaScript). Set where something comes from with `--from`, and its turn in a group with `--delay`. A container that moves doesn't also move its children. With reduced motion things only fade.
- Hosted on Railway from `apps/site/Dockerfile` (`deploy/railway.md`, step 4). It runs Next.js's `standalone` server, so there is no `next start`.
- Pages stay static (`ensureStatic` fails the build otherwise). Search engines are kept out (`robots` in `src/app/[lang]/layout.tsx`) until the site goes live.
- Show only what is true today: no invented riders, reviews or partners, and no city shown as live before it is.

## Apple app notes

- Swift 6 with strict concurrency, SwiftUI, `@Observable`. Lowest versions: iOS 18, watchOS 11.
- Code used by more than one target goes in `LoopiKit`. `LoopiCore` has no UI and no Apple-only frameworks, so its tests are fast.
- The API client is generated from the OpenAPI document and committed (`LoopiAPI/Generated`). Never edit it by hand. Only `LoopiAPI` sees its types: map them to `LoopiCore` models there, and give screens `LoopiError`.
- Values from a fixed list (city, mode, status) arrive as plain text. A model must accept one it doesn't know, because installed apps are older than the API.
- Folders in `apps/ios/Loopi` are read by Xcode itself: add files without touching `project.pbxproj`. Build settings per person go in `Config/Local.xcconfig` (git-ignored); never commit a team ID or the hosted API's address.
- Work a screen starts belongs to the screen (`.task(id:)`), not to a view that disappears when it starts: its task would be cancelled with it.
- Screens look like Aura only through `LoopiDesign`: `.foregroundStyle(.textInk)`, `.textStyle(.rowBold)`, `IconView(.bell)`, `.glassCard()`, `AuraBackground()`, `.buttonStyle(.main)`. Never a colour, font or size of its own. Its `Generated` folder comes from `design/`; an icon is added in `design/icons/icons.json`.
- What the rider chose (city, theme) is in `Preferences` (`LoopiStore`), read from the environment. The language belongs to iOS: never store it.
- A tab's screen goes inside `TabScreen` (title and profile circle), a page of Settings inside `SettingsScreen`. Rows to pick one from are a `ChoiceCard`. Show a setting only when it does something.
- A new Swift package or font needs its licence in Settings (`Licence`).
- `.textSub` goes on the background, a card or a sheet, never on clear glass (too weak at night).
- A sheet or a cover doesn't take over the app's limit for the text size: give its content `.limitedTextSize()`. Buttons that stand over a page that scrolls are `.quiet(on: .sheet)`, not clear glass.
- No `scaleEffect` around text, not even at 1: SwiftUI then cuts words at some positions ("Faste…").
- A debug build started with `-DesignGallery YES` shows every component; `-Greyscale YES` without colour, `-GetOff YES` on the warm background. Add a new component there and compare it with Figma.
- The running trip is the one `TripModel` (environment): start one with `.startingTrip($request)` or `.catching($ride)`, never beside them. The rules are in `LoopiCore` (`LiveTrip` gives a `TripMoment` for a time and a position), with the numbers in `TripRules`; change them only together with `contracts/fixtures/trip/`.
- The Live Activity can't use the network or location: the app or the server updates it. It shows a `TripGlance` and nothing else. Keep its data under 4 KB, and always set when it becomes stale. Its views are in `LoopiWidgets`; what the app needs too, and every text, is in `Shared`.
- An alert of a trip is told once, by the island or by a notification (`TripNotifier`). Never call `UNUserNotificationCenter` on the main thread: some of its calls wait, and the app froze.
- A debug build started with `-PlayTrip YES` shows 1×, 5× and 20× on a running trip and plays it instead of making it.
- The rider's position comes from `RiderLocation` (in the environment), only while a screen follows it. It stays in memory: never store or log it.
- Show departures only as `NearbyDepartures.current(at:)` gives them: it drops what has left and stops calling an old time live. When everything we knew has left (`hasRunOut`), we don't know what comes next: never say that nothing leaves.
- The map sits behind our own `TransitMap` view (`LoopiMap`: MapLibre on iPhone, later MapKit on the Watch). Only `LoopiMap` imports MapLibre. Its style is `design/map/style.json`; `@` words in it are filled in by `MapStyle`. A screen with a map shows `MapCredit` (the licences ask for it) and no `AuraBackground`.
- What stands on the map goes in as `MapMarkers`, and its texts for VoiceOver as `MapSpeech`. Markers are views in `LoopiDesign` that `MarkerImages` draws as pictures. Get a stop's ids from `StopPoles.ids(of:)`: in Sofia a pole has several. Panels over a map are `.glassCard(.sheet)` and stand in a safe area inset, so the map knows what they cover.
- What the rider picked on the map is a `MapChoice` (stop, vehicle or line) in `MapModel`. From another tab: `map.choose(…)`, then `navigator.openMap()`. Each tab's open pages are in `Navigator`.
- A page about a line or stop goes inside `CityScreen`, its days are `DayChips` (`nil` is today). When a day has no times, say that the timetable has none, never that nothing runs: a feed can have gaps.
- Alerts come from the one `AlertsModel` in the environment. Show the city's text as it is, and only the start from the data: Sofia's end dates and lists of lines are often wrong. When `isAvailable` is false we know nothing: never say that all is as planned.
- A line's vehicles stand on `LineRail`, coral only up to the live one that comes for the rider. Positions older than `isFresh` allows aren't shown.
- A label with only an icon uses `.labelStyle(.namedIcon)`: with the system's `.iconOnly` an `IconView` button has no name in VoiceOver.
- Saved stops, lines and places are in the one `SavedStore` (environment), changed only through `change { }`; a bookmark is a `SaveButton`. `SavedItems` has the rules (one home, one work). It is the rider's own data: never log it, and never throw away a file you can't read.
- The account is the one `AccountModel` (environment; `nil` rider: nobody is logged in), over `AccountClient` (`LoopiAPI`), which alone holds the session, in the Keychain. Its sync sends `SavedStore.changes` and takes the answer; the rules are in `SavedItems+Account`, with tests. Never lock anything behind `rider`, and never throw saved items away when a session ends.
- A text with an email or a name in it is `Text(verbatim: String(localized: …))`: a localized `Text` makes a tappable link of an address. In a toolbar only pictures show, so the letter of the profile circle is one (`Image(letter:scale:weight:)`).
- Pages for signing in are a `SignInScreen` with `FormField` and `SendButton`; what went wrong is a `SignInProblem`, under the field it is about or in a `NoteView`.
- A trip to plan is a `Trip` (from, to, time). Open its results with `RoutesPage`, from any tab's stack: `RoutesModel` asks and refreshes. The planner itself is one cover over all tabs (`navigator.isPlanning`), because a cover on a view that reloads closes with it.
- Show journeys only as `Journeys` gives them for a moment: it drops what has left and falls back to timetable times when news is old, as `NearbyDepartures` does. When nothing is left say that we found no way, never that nothing runs.
- Recent places are in `RecentStore`, on the phone only and never in the account. "My location" is never one of them.
- What a journey looks like on the map is a `MapRoute`; its number, start and flag are markers of their own. Names of stops may hide when they would cover each other.
- What a screen shows offline comes from `OfflineCopies.ofTheApp`, under a `CopyKey`: show the copy first, then ask. Keep only public timetable data there, never `NearbyDepartures` (its distances tell where the rider was). A page with old data says so with a `RefreshNote`; a line's "Live" from a copy is not news (`LinesNews`).
- Texts and icons for a failed request come from `LoopiError+Words`. `isNotInTimetable` means the city has taken the stop or line away: then there is no "Try again".
- Strings live in String Catalogs (`apps/ios/Shared/Localizable.xcstrings`), in Bulgarian, English, Ukrainian and German, with keys such as `error.offline.title` (`Text(.errorOfflineTitle)`) and a comment for the translator.
- Sample answers for tests are in `contracts/fixtures/api/`, recorded from the real API.

## Architecture rules

- The backend is a **modular monolith**, not microservices. Keep it that way unless asked.
- Modules call each other only through interfaces and never query each other's tables.
- HTTP handlers stay thin; logic lives in the module.
- External services (OpenTripPlanner, Photon, live feeds, push, mail) sit behind interfaces.
- Every city's live source has its own adapter behind `LiveFeed`. Apps never call a city's servers.
- Every time in an answer says whether it is `live`, `estimated` or `scheduled`. Never present a scheduled time as live.
- `/v1` stays compatible with released apps: add fields, don't rename or remove them.
- Time comes from an injectable clock so time-based rules are testable.
- Write the DTOs and the controller signature first; the generated contract then gives every app its types.
- The apps talk only to our API, plus the map tile server.
- Times are stored in UTC and shown in the city's time zone.
- Apps are feature-first; screens stay thin and logic lives in plain, tested code.

## Design rules

- The design is **Aura** (the user's choice, 24 Dec 2026): soft coloured light, glass, big thin numbers. Every value is in `design/tokens.json`, the rules in `project-scope.md` §8. Older looks (Sofia Sans, lavender, "Friendly signage") are gone; don't bring them back.
- Designs live in the Figma file "Loopi mobile app": pages for iPhone, iPhone Duo, Apple Watch, Android and the design system. Compare every new screen with them.
- Font: **Manrope**, Light for big numbers. The "loopi" wordmark alone is **Nunito Black**. Icons: **Phosphor** (Bold for actions, Fill for meaning) and our own bus stop icon. Apple and Google buttons use their own logos and colours.
- Colours have one job each: coral is the rider's own ride (progress bar, route, position), lime `#E0EF4B` is only a live bus on the map, dark ink (white at night) is the main button, the selected day or filter and bus stops. Text on coral or lime is always dark, in dark mode too.
- Minutes are a big plain number, never inside a ring.
- One progress bar everywhere, the ride bar: a soft tube, coral fill, the bus inside, plain dots for stops. Solid is live, a dashed outline is timetable.
- One main button per screen. Lime and coral are never buttons; no lime or green screen backgrounds.
- Glows only on screens without a map. Maps are plain, and the coral route has a dark outline in the light theme.
- A bus stop is a dark rounded square with a person under a shelter, never a bus.
- Status is always an icon and a word: Live, late, Estimated, Timetable, No live data.
- The profile circle (`Aura/Profile circle`) is top right on Now, Map, Lines and Saved, and only there: photo, else first letter, else a person. It opens Settings.
- iPhone Duo: keep the top right corner free; the menu stands under the camera. Use the standard SwiftUI tab bar and toolbar, which do this.
- Use the tokens, not hard-coded colours in components.
- Motion explains change. Respect reduce motion.
- Accessible: text pairs keep 4.5:1 contrast in both themes (`ContrastTests` in `LoopiDesignTests` holds the app's; add a new pair there); every control has a role and a name; text grows with the phone's text size up to 2×, so controls take minimum heights, not fixed ones; tap targets are at least 44 points (a larger hit area when the visual is smaller).
- Readable without colour: some riders are colour-blind. Colour is never the only signal; pair it with a word, icon, shape or a clear difference in lightness (selected days and filters are filled dark with light text, no ring; the chosen tab has the filled icon, the others outlines, because iOS draws the tab bar). Check new screens in greyscale.

## Every feature

- Works in all four cities, with and without live data.
- Bulgarian, English, Ukrainian and German strings, light and dark themes.
- Loading, empty, error, offline and stale states.
- Tests for the logic. Run `make test` and `make check` before calling it done.
- Keep `README.md` true, but don't touch it on every PR. Update it in the same change only when the change makes it wrong or incomplete: above all, how to run Loopi on your own machine (prerequisites, setup and dev commands, env variables, local addresses), and also its feature list or "How it works" when something big changes. Keep it compact.

## Safety

- Never commit `.env`, keys, or anything in `data/`.
- Use a city's data only with a licence or written permission that covers a paid app (`project-scope.md`, section 2). Never use a private endpoint taken from another app or website.
- The rider's position is never stored on the server or put in an address.
- An account is optional. Never lock a feature behind it.
- The repository is public since 24 Dec 2026: anything pushed, in any branch, pull request or CI log, can be read and copied by anyone. Never put personal details, the hosted API's address or filled-in data request letters in it.
- No branch rule enforces checks before a merge yet: make sure CI is green yourself. CI doesn't check the iPhone app on pull requests (GitHub had no free Mac): run `make check` and `make test` on the Mac when `apps/ios` or the contract changed.
- Don't log tokens, passwords or locations.
