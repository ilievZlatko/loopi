# App updates over the air (EAS Update)

Release builds of the app check for new app code when they start. When `main` gets app changes, CI publishes them with [EAS Update](https://docs.expo.dev/eas-update/introduction/), and installed release builds pick them up without being rebuilt or reinstalled.

## What travels as an update, and what needs a new build

| Change | How it reaches an installed app |
|---|---|
| Screens, logic, styles, strings, images (`apps/mobile/src`, `locales`, `assets`) | An update, published by CI on merge |
| A package with native code, an `app.json` / `app.config.ts` change, an Expo SDK upgrade, the app icon | A new build (`pnpm ios --device --configuration Release`) |
| API changes | Neither: Railway deploys the API, and the app uses it straight away |

Updates only reach builds with the same **runtime version**. The policy is `appVersion`, so that's `version` in `app.json` (`0.2.0` now). When a change needs a new build, raise `version` in the same PR. Builds on the old version then stop receiving updates they couldn't run.

## How it's set up

- **Project:** `@ilievzlatko/loopi` on expo.dev (`extra.eas.projectId` in `app.json`).
- **Channel:** builds ask for the `production` channel (`updates.requestHeaders` in `app.json`). Builds made with `expo run:ios` / `run:android` don't get a channel from EAS Build, so it's set there. The channel points at the `production` branch.
- **Build settings:** CI has no `.env`. `eas update --environment production` reads `EXPO_PUBLIC_*` variables from the EAS **production** environment (expo.dev → project → Environment variables). `EXPO_PUBLIC_LOOPI_API_URL` there is the Railway API. Add any new `EXPO_PUBLIC_*` setting there too.
- **CI:** the `Publish app update` job in `.github/workflows/ci.yml` runs on pushes to `main`, after the backend and mobile checks pass. It only publishes when the push changed `apps/mobile`, `packages/api-client` or `pnpm-lock.yaml`, and it uses the commit's first line as the update message.

## One-time: let CI publish

The job is skipped until GitHub has an Expo token.

1. On expo.dev, open **Account settings → Access tokens** and create a token (for example "loopi GitHub Actions").
2. In GitHub, open the repository's **Settings → Secrets and variables → Actions → New repository secret**. Name it `EXPO_TOKEN` and paste the token.

Don't put the token anywhere else.

## On the phone

A release build downloads a new update in the background when it starts, and runs it the next time it starts. So after CI publishes, close Loopi fully (swipe it away), open it, wait a few seconds, then close and open it once more.

Development builds (`pnpm ios`) load code from `pnpm dev` instead and ignore published updates.

## Publishing by hand

From `apps/mobile`, signed in with `npx eas-cli login`:

```bash
npx eas-cli@latest update --channel production --environment production --message "What changed"
```

This goes straight to every installed release build, so prefer letting CI do it after the checks pass.

## When an update doesn't arrive

1. Check the job ran and published: the **Publish app update** job in the Actions run, and the update under the project's **Updates** on expo.dev.
2. Check the update's runtime version matches the installed build's (`version` in `app.json` when it was built).
3. Builds made before EAS Update was added (before December 2026) have no update support: reinstall once.
4. Remember the two cold starts above.

See also Expo's [debugging guide](https://docs.expo.dev/eas-update/debug/).
