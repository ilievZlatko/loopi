# Product

<!-- impeccable:product-schema 1 -->

The short product record for design work. `project-scope.md` holds the full detail and wins if the two differ.

## Platform

adaptive

One product, designed natively for each system. Release order: iPhone and Apple Watch first, then Android phones, then Wear OS. Until the Android phases start, design work is for iPhone and Watch.

## Stack

Swift 6 and SwiftUI on Apple (iOS 18 and watchOS 11 or later). Kotlin and Jetpack Compose on Android and Wear OS. The existing NestJS API serves all of them. The retired Expo ticket app is the git tag `expo-app-final`: not a base or a visual reference for new work.

## Users

**Primary: daily riders.** They know their lines and want to know when to leave, often on the move, one-handed, or with a glance at a locked phone or a wrist. When needs conflict on a screen, they win: speed and glanceability come first.

**Secondary:**

- Students and young people, on their own or with friends.
- Visitors who don't know the lines or read Cyrillic. They must be able to finish every task, but not at the cost of the daily rider's speed.

## Product Purpose

Loopi shows what public transport leaves nearby now, plans a way to anywhere in town, then rides along: the next stop, the minutes left and when to get off.

It succeeds when a rider in any of the four launch cities can see what leaves nearby, plan a route, start a trip, lock the phone and get off at the right stop, guided by the Dynamic Island, the Lock Screen or the Watch.

## Positioning

Loopi stays with the rider for the whole trip without the phone being unlocked, and always says how sure it is of a time. Moovit, Google Maps, Timey and transit.bg already serve these cities; Loopi aims to win on the live trip, the Watch, honest times and design.

## Operating Context

- Used at stops, while walking, and on board: in sunlight and at night, with weak GPS or no connection.
- Surfaces beyond the app: Dynamic Island, Lock Screen, Apple Watch, complications, Smart Stack and widgets.
- Launch cities, together: Sofia, Plovdiv, Varna and Burgas. Never a design that only works in one.
- Not every city has live data. A city without it still gets planning, timetables and trip guidance.
- Languages: Bulgarian, English, Ukrainian and German. Stop and street names are in Cyrillic for Bulgarian and Ukrainian, Latin for English and German.

## Capabilities and Constraints

- Four tabs: Now (home), Map, Lines, Saved. Search ("Where to?") is on Now and Map. The profile circle, top right on all four, opens Settings with the account on top. A small trip card sits above the tabs while a trip runs.
- Every time is **Live**, **Estimated** or from the **Timetable**, and says which. A live time that stops updating for 90 seconds falls back to the timetable and says so.
- An account is optional: it keeps saved stops, lines and places the same on every phone. Nothing is locked behind it.
- No ads, no advertising or tracking SDKs.
- The rider's position is never stored on the server. Without an account, saved items stay on the device and in the rider's own iCloud.
- No selling, holding, showing or checking tickets, and no fare payments. Loopi may explain how to pay and link to the official way.
- City data is used only with a licence or written permission that covers a paid app.
- iOS limits: a Live Activity can't use the network or location itself, runs for up to 8 hours, and starts from the open app or a button. Widgets refresh rarely, so they show clock times, not countdowns.

**Undecided:**

- What Loopi Plus (the subscription) includes, and its price. Safety and basic information will never be behind it.
- Whether the Watch tracks a trip from its own GPS.
- Live data in Varna, Burgas and Plovdiv, which depends on permission. Sofia's licence still needs written confirmation.

## Brand Commitments

- Name: **Loopi**. Tagline: *Hop on. Loop in.* The trademark and domain check is still to do.
- The bus is the logo. Its four moods tell the rider how sure Loopi is: awake (live), asleep (no live data or no buses), late (late or changed), happy (arrived).
- No transport operator's name, logo or branding without written permission, except the data credit a licence asks for.
- The visual system is already decided: **Aura**. See `project-scope.md`, section 8, `design/tokens.json` and the Figma file "Loopi mobile app".

## Evidence on Hand

- Screens for iPhone, iPhone Duo, Apple Watch, Android and Wear OS in the Figma file.
- City data status in `project-scope.md`, section 2; request texts in `docs/data-requests/`.
- `docs/designs.jpg` shows four of the designed iPhone screens.
- None yet, so never invent them: riders, reviews, ratings, press, usage numbers, partnerships with cities or operators, prices.

## Product Principles

1. **The answer first.** Line, minutes, direction. Everything else is a tap away.
2. **Live means live.** Say how sure we are; never pass off a scheduled time as a live one.
3. **Ride along.** A whole trip can be followed without unlocking the phone.
4. **Every city, whole.** All four cities get the full app, with or without live data.
5. **At home on each platform.** The same product, designed for its system, not copied across.

## Accessibility & Inclusion

- Some riders are colour-blind: colour is never the only signal. Pair it with a word, icon, shape or clear difference in lightness, and check new screens in greyscale.
- Text contrast of at least 4.5:1 in light and dark themes.
- Text grows with the system size up to 200%. Tap targets are at least 44 pt (48 dp on Android).
- Every control has a role and a name for VoiceOver and TalkBack.
- Reduce motion is respected.
