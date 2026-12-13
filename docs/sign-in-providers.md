# Turning on Google and Apple sign-in

Email and password sign-in works out of the box. Google and Apple stay off until the steps below are done: the server reports them as off. The app still shows their buttons, and a tap says the provider isn't available yet.

Settings go in your local `.env`, for the server and (as `EXPO_PUBLIC_*` values) for the app. None of these IDs are secret, but keep them out of commits anyway, so the repository stays free of personal account details.

## Google (free)

1. In [Google Cloud Console](https://console.cloud.google.com/), create a project, then **APIs & Services → OAuth consent screen**: External, app name "Loopi", add yourself as a test user.
2. Under **Credentials → Create credentials → OAuth client ID**, create three clients:
   - **Web application**: its client ID is the *server client ID*.
   - **iOS**: bundle ID `dev.loopi.loopi`.
   - **Android**: package `dev.loopi.loopi` and the SHA-1 of your debug key:
     `keytool -list -v -keystore ~/.android/debug.keystore -alias androiddebugkey -storepass android -keypass android`
3. Server, in `.env`: the client IDs whose tokens the API accepts.
   ```
   LOOPI_GOOGLE_CLIENT_IDS=<web client ID>,<iOS client ID>
   ```
4. App, in `.env`. With the iOS client ID set, the app's build adds Google's URL scheme itself (`apps/mobile/app.config.ts`); rebuild with `pnpm ios` and `pnpm android`.
   ```
   EXPO_PUBLIC_LOOPI_GOOGLE_IOS_CLIENT_ID=<iOS client ID>
   EXPO_PUBLIC_LOOPI_GOOGLE_WEB_CLIENT_ID=<web client ID>
   ```

## Apple (paid Apple Developer membership)

1. In `.env`, set `LOOPI_APPLE_SIGN_IN=1`, which adds the **Sign in with Apple** capability to the iOS build, then `pnpm ios`. Xcode needs a team with a paid membership to sign it. Without the setting, `app.config.ts` takes the capability out, so a free Apple ID can install the app on an iPhone.
2. Server, in `.env`:
   ```
   LOOPI_APPLE_CLIENT_IDS=dev.loopi.loopi
   ```
3. Apple sign-in is offered on iOS only. On Android it would need an Apple service ID and a public web redirect, which Loopi doesn't have yet.

Apple shares the user's name only on the first sign-in, and may give a private relay email. The server keeps both.

The first time a Google or Apple account signs in, Loopi fills in what the Loopi account lacks: the name, and Google's profile photo. It never replaces a name or photo the rider set. The server fetches the photo only from Google's photo host (`*.googleusercontent.com`, over https, at most 512 KB); if that fails, the account just shows initials.

## Checking it

`GET http://127.0.0.1:8080/v1/auth/providers` shows which providers the server has on. A provider's button signs in only when the server has it on and the build was set up for it; otherwise a tap says it isn't available yet.

Neither works in Expo Go: they need the development build.
