# Turning on Google and Apple sign-in

Email and password sign-in works out of the box. Google and Apple stay off until the steps below are done: the server reports them as off, and the app hides their buttons.

Settings go in your local `.env` (server) and in `--dart-define` values (app). None of these IDs are secret, but keep them out of commits anyway, so the repository stays free of personal account details.

## Google (free)

1. In [Google Cloud Console](https://console.cloud.google.com/), create a project, then **APIs & Services → OAuth consent screen**: External, app name "Loopi (demo)", add yourself as a test user.
2. Under **Credentials → Create credentials → OAuth client ID**, create three clients:
   - **Web application**: its client ID is the *server client ID*.
   - **iOS**: bundle ID `dev.loopi.loopi`.
   - **Android**: package `dev.loopi.loopi` and the SHA-1 of your debug key:
     `keytool -list -v -keystore ~/.android/debug.keystore -alias androiddebugkey -storepass android -keypass android`
3. Server, in `.env`: the client IDs whose tokens the API accepts.
   ```
   LOOPI_GOOGLE_CLIENT_IDS=<web client ID>,<iOS client ID>
   ```
4. iOS: in `apps/mobile/ios/Runner/Info.plist`, add the iOS client's *reversed* client ID (`com.googleusercontent.apps.…`) as a URL scheme, so Google can return to the app:
   ```xml
   <key>CFBundleURLTypes</key>
   <array>
     <dict>
       <key>CFBundleTypeRole</key>
       <string>Editor</string>
       <key>CFBundleURLSchemes</key>
       <array>
         <string>com.googleusercontent.apps.YOUR-IOS-CLIENT</string>
       </array>
     </dict>
   </array>
   ```
5. App: pass the IDs when running, for example in `.env` (which `make dev` reads) or on the command line:
   ```
   --dart-define=LOOPI_GOOGLE_IOS_CLIENT_ID=<iOS client ID>
   --dart-define=LOOPI_GOOGLE_SERVER_CLIENT_ID=<web client ID>
   ```

## Apple (paid Apple Developer membership)

1. In Xcode, open `apps/mobile/ios/Runner.xcworkspace`, select the **Runner** target → **Signing & Capabilities**, pick your team, and add the **Sign in with Apple** capability.
2. Server, in `.env`:
   ```
   LOOPI_APPLE_CLIENT_IDS=dev.loopi.loopi
   ```
3. Apple sign-in is offered on iOS only. On Android it would need an Apple service ID and a public web redirect, which a local demo doesn't have.

Apple shares the user's name only on the first sign-in, and may give a private relay email. The server keeps both.

## Checking it

`GET http://127.0.0.1:8080/v1/auth/providers` shows which providers the server has on. The log line `sign-in providers` at API start-up says the same.
