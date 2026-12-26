# Turning on Google and Apple sign-in

Email and password sign-in works out of the box. Google and Apple stay off until the steps below are done: the API reports them as off.

The API's settings go in your local `.env`. None of these IDs are secret, but keep them out of commits anyway, so the repository stays free of personal account details. The iPhone app has no buttons for them yet: they come with the first provider that is on.

## Google (free)

1. In [Google Cloud Console](https://console.cloud.google.com/), create a project, then **APIs & Services → OAuth consent screen**: External, app name "Loopi", add yourself as a test user.
2. Under **Credentials → Create credentials → OAuth client ID**, create a client for each platform: **Web application** (its ID is the *server client ID*), **iOS** (the app's bundle ID) and later **Android** (the package name and the signing key's SHA-1).
3. In `.env`, the client IDs whose tokens the API accepts:
   ```
   LOOPI_GOOGLE_CLIENT_IDS=<web client ID>,<iOS client ID>
   ```

## Apple (paid Apple Developer membership)

1. Add the **Sign in with Apple** capability to the app in Xcode. It needs a team with a paid membership.
2. In `.env`, the app's bundle ID:
   ```
   LOOPI_APPLE_CLIENT_IDS=<bundle ID>
   ```
3. On Android it would also need an Apple service ID and a public web redirect, which Loopi doesn't have yet.

Apple shares the user's name only on the first sign-in, and may give a private relay email. The API keeps both.

The first time a Google or Apple account signs in, Loopi fills in what the Loopi account lacks: the name, and Google's profile photo. It never replaces a name or photo the rider set. The API fetches the photo only from Google's photo host (`*.googleusercontent.com`, over https, at most 512 KB); if that fails, the account just shows initials.

## Checking it

`GET http://127.0.0.1:8080/v1/auth/providers` shows which providers the API has on.
