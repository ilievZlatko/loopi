# Loopi

*Hop on. Loop in.* A public transport tickets and journey app for young people in Varna, Bulgaria. Expo (React Native) app, NestJS API, all TypeScript in one pnpm workspace.

**Loopi is meant to become a real app.** For now it runs locally with placeholder fares and test payments, and its tickets aren't valid on vehicles until there is an agreement with the operator (`project-scope.md` §10, "Before launch"). Don't use a transport operator's name, logo or branding without its written permission.

## Planning documents

Read the relevant one before starting a feature:

- `project-scope.md`: screens (numbered), ticket rules, design direction, quality targets
- `implementation-plan.md`: phases, tasks, definition of done
- `tech-stack.md`: architecture, packages, data model, API outline, offline QR design

If a decision changes, update the affected documents in the same change.

## Layout

```
apps/mobile/          Expo app: src/app/ (routes), src/core/, src/design/, src/features/<name>/, locales/
apps/api/             NestJS API: src/<module>/, drizzle/ (migrations), openapi.json (generated)
packages/api-client/  The app's typed API client, generated from openapi.json
deploy/               docker-compose.yml
data/                 timetable and street data (git-ignored)
```

## Commands

| Command | Does |
|---|---|
| `pnpm install` | Install dependencies |
| `pnpm services` / `pnpm services:stop` | PostgreSQL and Mailpit (inbox at http://127.0.0.1:8025) |
| `pnpm bootstrap` | One-time setup on a fresh checkout (`.env`, install, services, routing and place search data, iOS build); asks before downloads and the build, skips what's done |
| `pnpm dev` | Everything: services, OpenTripPlanner and Photon (when their data is built), the API (restarts on change) and the Expo dev server; in it `i` opens iOS, `a` Android, `r` reloads. `pnpm dev:ios` / `pnpm dev:android` also open the app. Starts Docker Desktop if needed |
| `pnpm ios` / `pnpm android` | Build the development app and open it on the simulator or emulator (`pnpm ios --device` for a connected iPhone). Needed once, and after adding a native package |
| `pnpm api` / `pnpm app` | Just the API (needs `pnpm services`), or just the Expo dev server. These and `pnpm dev` read `.env` through `scripts/with-env.sh` |
| `pnpm generate` | After changing a controller or DTO: rewrite `apps/api/openapi.json` and the app's types. CI fails if they drift |
| `pnpm migration --name …` | After changing `apps/api/src/database/schema.ts`: write the SQL migration. Migrations run at API start-up |
| `pnpm test` | API and app tests (`pnpm test:api`, `pnpm test:app`). Database tests use the Docker PostgreSQL and are skipped when it isn't running |
| `pnpm check` | ESLint, typecheck for every package, Prettier check (`pnpm lint` is the first two) |
| `pnpm fmt` | Prettier |
| `pnpm db:reset` | Delete the local database and start empty (asks first) |
| `pnpm data` | Fetch the Varna GTFS feed and the OpenStreetMap extract into `data/otp/`, cut to Varna (needs `brew install osmium-tool`) |
| `pnpm feed` | Look for a newer timetable feed; when there is one, rebuild the routing graph and restart OpenTripPlanner. `pnpm dev` and the API warn two weeks before the feed ends |
| `pnpm routing:build` / `pnpm routing` | Build the OpenTripPlanner graph, then run OpenTripPlanner (GraphQL at http://127.0.0.1:8180/otp/gtfs/v1). `pnpm routing:stop` stops it |

Node is pinned by `.nvmrc`, pnpm by `packageManager` in `package.json`. TypeScript is 6.0 (the Nest CLI and its Swagger plugin need it).

## Library docs

Use the Context7 MCP server (`.mcp.json`) to look up current docs for packages and tools (Expo, Expo Router, NativeWind, NestJS, Drizzle, OpenTripPlanner) instead of relying on memory. For Expo, also read the versioned docs for the SDK in `apps/mobile/package.json` (see `apps/mobile/AGENTS.md`).

## Agent skills

- `.claude/skills/`: Draftbit's mobile-taste suite (MIT, `MOBILE-TASTE-LICENSE`): `mobile-taste` for building screens, `mobile-design-review` for audits, `mobile-design-system`, `mobile-nav-plan` and the redesign skills. Loopi's own design rules below win where they differ.
- `.claude/skills/`: Emil Kowalski's animation skills (MIT, `EMIL-SKILLS-LICENSE`, from `emilkowalski/skills`): `animate-expo` for building motion with Reanimated and Gesture Handler, `gestures`, `choreograph`, `interrupt-ui`, `emil-design-eng`, and for audits `review-animations` (run by name), `improve-animations`, `find-animation-opportunities` and `remove-animations`. Their web examples don't apply. Loopi's own rules win: the floating pill tab bar stays (not `NativeTabs`), and every animation respects reduce motion.
- `.claude/skills/nestjs-best-practices`: Kadajett's NestJS rules (MIT, per its `SKILL.md`, from `Kadajett/agent-nestjs-skills`), for writing and reviewing API code. Its TypeORM, microservice and queue rules don't apply; the API notes below win where they differ (Drizzle, `ApiError`, one module per table set).
- `.claude/settings.json` turns on Expo's official plugin (`expo@claude-plugins-official`): Expo skills and the Expo MCP server. Run `/mcp` once to sign in to Expo.

## API notes

- Never edit generated files: `apps/api/openapi.json`, `packages/api-client/src/schema.d.ts`, `apps/api/drizzle/`. Change the code or the schema and run `pnpm generate` or `pnpm migration`.
- Swagger UI for trying the API is at `/docs` while it runs (`LOOPI_API_DOCS=off` turns it off).
- The OpenAPI document comes from the controllers and DTOs through the `@nestjs/swagger` CLI plugin: DTOs live in `*.dto.ts` files, doc comments become descriptions, the method name is the `operationId`. Document error answers with `@Api…Response({ type: ErrorDto })`.
- Errors are thrown as `ApiError` and always reach the client as `{ "error": { "code", "message" } }`; clients act on the code.
- Each module owns its tables (`src/database/schema.ts` marks which) and is the only one that queries them. Others use its exported service.
- Endpoints that need a rider use `@UseGuards(AccessTokenGuard)` and `@CurrentUser()`; they answer 401 without one.
- Every route is rate-limited by a global `ThrottlerGuard` (120 a minute per address); set tighter limits with `@Throttle`, and `@SkipThrottle` only for the health check.
- Injected classes must be value imports (not `import type`): Nest reads them at runtime.
- Time comes from the injected `Clock`; tests use `FakeClock`. Mail goes through `Mailer`; tests use `MemoryMailer`.
- Tests: `*.spec.ts` beside the code; HTTP and database tests in `test/*.e2e.ts` with `createTestApp()`, which migrates a throwaway database.

## App notes

- Routes live in `src/app/` (Expo Router); nothing else goes there, tests included. Signed-out riders only see `(auth)`, guarded by `Stack.Protected` in the root layout.
- Style with NativeWind classes and the theme tokens (`bg-surface`, `text-text-muted`, `bg-primary`, `rounded-card`). Raw values only where a class can't go (SVG, gradients, icon colours), through `useTheme()`. Colours are in `src/design/tokens.ts` and `global.css`; a test keeps them in step.
- Text goes through the `Text` component, which picks the Inter file for the weight (`weight="semibold"`); only the "loopi" wordmark is Nunito Black.
- Build screens from `src/design/components` (`Button`, `IconButton`, `Card`, `Chip`, `Segmented`, `TextField`, `Skeleton`, `EmptyState`, `ErrorState`, `GlassSurface`) before writing a one-off; the debug gallery (Settings → Developer) shows them all. Timings come from `src/design/motion.ts`, haptics from `src/design/haptics.ts`.
- Strings live in `locales/en.json` and `locales/bg.json`; a test checks both have the same keys.
- Call the API through `api` (signed-in, refreshes once on 401) or `publicApi` from `src/core/api/api.ts`, wrapped in `guardApi`, which throws `ApiException` with the API's error code (`offline` without a connection).
- Build settings come from `EXPO_PUBLIC_*` variables in `.env`; see `src/core/config.ts`. Google and Apple sign-in are added to the native build only when set up (`app.config.ts`).
- Add packages with `npx expo install` (in `apps/mobile`) so versions match the SDK. A package with native code needs `pnpm ios` / `pnpm android` again.

## Architecture rules

- The backend is a **modular monolith**, not microservices. Keep it that way unless asked.
- Modules call each other only through interfaces and never query each other's tables.
- HTTP handlers stay thin; logic lives in the module.
- External services (OpenTripPlanner, Photon, payments, mail) sit behind interfaces.
- Time comes from an injectable clock so ticket expiry is testable.
- Write the DTOs and the controller signature first; `pnpm generate` then gives the app its types.
- The app talks only to our API, plus the map tile server.
- Money is integer euro cents. Times are stored in UTC and shown in `Europe/Sofia`.
- The app is feature-first: `src/features/<name>/` holds its components, hooks and plain logic; screens stay thin.

## Design rules

- Font: **Inter** (Light for big titles and numbers); the "loopi" wordmark alone is **Nunito Black**. Icons: **Phosphor** (Regular; Fill for selected; Duotone for ticket cards, onboarding, empty states). Apple and Google buttons use their own logos.
- Brand colour is soft lavender `#B4ABF0` with ink `#111111` text on it; accent text and icons use `primaryText` (`#5A4EC2`, `#CFC8FA` on dark). Chartreuse `#E0EF4B` is for stop pins, bus markers on the line map and positive actions. Backgrounds `#E9E9E4` and `#0E0E10`, cards white and `#1A1A1D`. Full token table in `project-scope.md` §7.2.
- Style: soft and rounded, modern. Frosted-glass cards and menus over the map, a floating pill tab bar, radii 16–32.
- Use colour sparingly inside the app: neutral screens, white or glass cards. Buttons: main actions are black (`cta`, white in dark); actions that commit something good (Buy, Pay, Activate, Start trip) are chartreuse (`accent`, the `positive` variant); lavender (`primary`) is for selections, never a main button. Only the brand screens (splash, sign in, create account) use the misty gradient background.
- Designs live in the Figma file "Loopi mobile app" (core screens, variables, components).
- Use theme tokens, not hard-coded colours in components.
- Motion explains change. Respect reduce motion.
- Accessible: text pairs keep 4.5:1 contrast in both themes (a test checks the tokens); every control has a role and a name; text grows with the phone's text size up to 2×, so controls take minimum heights, not fixed ones; tap targets are at least 44 points (`hitSlop` when the visual is smaller).
- Readable without colour: some riders are colour-blind. Colour is never the only signal; pair it with a word, icon, shape or a clear difference in lightness (selected day tiles and filter chips: lavender fill plus bolder ink text, no ring). Check new screens in greyscale.

## Every feature

- English and Bulgarian strings (`locales/*.json`), light and dark themes.
- Loading, empty, error and offline states.
- Tests for the logic. Run `pnpm test` and `pnpm check` before calling it done.
- Keep `README.md` true, but don't touch it on every PR. Update it in the same change only when the change makes it wrong or incomplete: above all, how to run Loopi on your own machine (prerequisites, setup and dev commands, env variables, local addresses, test payments), and also its feature list or "How it works" when something big changes. Keep it compact.

## Safety

- Never commit `.env`, keys, or anything in `data/`. The timetable feed's license is unconfirmed; it must be confirmed before release.
- Until launch, payments use the fake provider or Stripe **test** keys only. Live keys never go in the repository or a development setup.
- Don't log tokens, passwords or locations.
