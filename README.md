# Loopi

*Hop on. Loop in.*

A public transport tickets and journey app for young people in Varna, Bulgaria. An Expo (React Native) app and a NestJS API, all TypeScript, in one pnpm workspace.

> Until launch, fares are placeholders, payments use test mode and tickets are not valid on vehicles. Loopi is not affiliated with any transport operator.

## Status

Accounts work end to end: splash, sign in, create account, forgot password (a 6-digit code by email), guest mode, and the Plan · Tickets · Schedule · Settings tabs. See [implementation-plan.md](implementation-plan.md).

## Requirements

- Node 24.13 (`.nvmrc`) and pnpm 11 (`corepack enable`)
- Docker
- Xcode for iOS; Android Studio and the Android SDK for Android

## Run

```bash
cp .env.example .env
```

```bash
pnpm install
```

```bash
pnpm services
```

The first time, and after adding a package with native code, build the app on a simulator or emulator:

```bash
pnpm ios
```

```bash
pnpm android
```

Then day to day, the API and the Expo dev server together:

```bash
pnpm dev
```

The API answers at <http://127.0.0.1:8080/v1/health>. Mailpit catches email (password codes) at <http://127.0.0.1:8025>.

### On your phone with Expo Go

Expo Go can open the app without a build while it uses no native code beyond Expo Go's. Put your Mac's network address in `.env` as `EXPO_PUBLIC_LOOPI_API_URL=http://<address>:8080`, run the API with `LOOPI_HTTP_ADDR=0.0.0.0:8080`, then:

```bash
cd apps/mobile && pnpm exec expo start --go --lan
```

Scan the QR code with the phone's camera (iPhone) or with Expo Go (Android). Phone and Mac must be on the same Wi-Fi.

## Check

```bash
pnpm test
```

```bash
pnpm check
```

## Layout

```
apps/mobile/          Expo app
apps/api/             NestJS API, Drizzle migrations, openapi.json
packages/api-client/  The app's typed API client, generated from openapi.json
deploy/               Docker Compose for PostgreSQL and Mailpit
```

## Documents

- [Project scope](project-scope.md)
- [Implementation plan](implementation-plan.md)
- [Tech stack](tech-stack.md)
- [Turning on Google and Apple sign-in](docs/sign-in-providers.md)
