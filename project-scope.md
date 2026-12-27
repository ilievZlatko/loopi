# Loopi: Project Scope

> *Hop on. Loop in.*
> Live public transport for Bulgaria, on your phone and your wrist.

Related documents: [implementation-plan.md](implementation-plan.md) · [tech-stack.md](tech-stack.md)

**Concept change, 24 Dec 2026.** Loopi no longer sells or shows tickets: it can't take fare payments, so it can't issue valid ones. It is now a live transit app for Bulgarian cities, close in idea to [Momego](https://apps.apple.com/us/app/momego-bus-transit-tracker/id1281251210), built natively for each platform. The ticket app (Expo, Varna only) is kept as the git tag `expo-app-final`.

---

## 1. Overview

Loopi opens on what leaves near you, now. It shows live buses where the city publishes them, plans a way to anywhere in town, and then rides along: the next stop, the minutes left and when to get off, in the app, in the Dynamic Island, on the Lock Screen and on the Apple Watch.

| | |
|---|---|
| **Type** | A real app, meant for release |
| **Order of release** | 1. iPhone and Apple Watch · 2. Android phones · 3. Wear OS watches |
| **Built with** | Swift and SwiftUI on Apple; Kotlin and Jetpack Compose on Android; the existing NestJS API behind both |
| **Cities at launch** | **Sofia, Plovdiv, Varna and Burgas, together** |
| **Next** | Other big Bulgarian cities, then the EU |
| **Languages** | Bulgarian, English, Ukrainian and German. Stop and street names are in Cyrillic for Bulgarian and Ukrainian, Latin for English and German |
| **Account** | Optional. Everything works without one; an account keeps stops, lines and places the same on every phone (section 6.5) |
| **Income** | Loopi Plus, a subscription through the App Store and later Google Play (section 7) |

### 1.1 Who it's for

- People who ride every day and want to know when to leave.
- Students and young people, on their own or with friends.
- Visitors who don't know the lines or read Cyrillic.

### 1.2 Goals

1. The next departure near you is on screen within 2 seconds of opening the app.
2. A rider can follow a whole trip without unlocking the phone.
3. The app never passes off a timetable time as a live one.
4. All four launch cities get the full app. A city without live data still gets planning, timetables and trip guidance.

### 1.3 Must-haves for the first release

These are fixed. The release waits for them:

- A native SwiftUI iPhone app.
- The **Dynamic Island** and Lock Screen trip, which carry on when the app is minimised.
- The **Apple Watch** app with the live trip.
- Sofia, Plovdiv, Varna and Burgas.

### 1.4 Not included

- Selling, holding, showing or checking tickets.
- Taking fare payments. Loopi can say how to pay in each city and link to the official way.
- An operator's name, logo or branding used as if it were ours. Names appear only as the data credit a licence asks for.

---

## 2. Cities and data

What we know on **24 Dec 2026**. "Live" means vehicle positions or real delays, not timetable times.

| City | Timetable | Live data | What we need |
|---|---|---|---|
| **Sofia** | Open feed from the Urban Mobility Centre | **Yes,** for buses, trams and trolleybuses. Public feeds for positions, delays and alerts, checked and answering. Metro isn't in them | Written confirmation of the licence. A third-party project reads it as CC BY 4.0 for positions and CC BY-SA for the rest |
| **Varna** | On the national access point. **Ends 31 Dec 2026** | **Exists**, on the city's own traffic site and on transit.bg. No public feed found | Access and terms from the municipality, OP TASRUD and Gradski Transport |
| **Burgas** | From Burgasbus. transit.bg credits it as CC BY 4.0. **Its file lacks most return trips** of several lines (15 has 49 out and 1 back; 15А, 3, 6, 7 and 8 are alike), so many ways back into the centre are missing from ours | **Exists** on transit.bg. An April 2026 article says it was cut off for a while | Access and terms from Burgasbus |
| **Plovdiv** | On the national access point. **Ends 31 Dec 2026** | **None published**, says transit.bg. A municipal app with live locations was reported in April 2026 | Ask the municipality's transport control unit to share its feed |

**Rules**

- We use a source only with a licence or written permission that covers a paid app. Never a private endpoint taken from another app or website.
- Each city has its own data credit in Settings.
- Varna municipality has approved three public information requests about this data, the latest on 17 Dec 2026. The answers are behind a login, so we haven't read them. They may already hold the feed address and terms.

### 2.1 Live and scheduled

| City has | Departures | Vehicles on the map | Live trip |
|---|---|---|---|
| Live positions and delays | **Live** minutes | Moving, with how old the position is | Follows the real vehicle and the rider |
| Live positions only | Estimated from the positions | Moving | The same |
| Timetable only | **Scheduled** clock times | None as live | Follows the rider's own location, with the timetable |

- Live and scheduled always differ by a word and an icon, not only by colour.
- A live time that stops updating for 90 seconds falls back to scheduled and says so.
- A city gains live data on the server, with no app update.

---

## 3. Navigation

Four tabs in the dock at the bottom: **Now · Map · Lines · Saved**.

- **Now** is home: what leaves soon from the stop nearest to you. Of the stops at most 250 metres farther than the nearest, the first where something leaves within 15 minutes comes up. The stop's name at the top switches to another stop; the one on screen stays until you move.
- **Map** shows stops and live buses around you.
- **Lines** has every line and stop with its timetable.
- **Saved** holds places, stops, lines and trips.
- **Search is one tap away:** "Where to?" is at the top of Now and Map and opens the trip planner. **Home** beside it gives the best way home in one tap.
- **The profile circle** is at the top right of all four tabs: the rider's photo, else the first letter of their name, else a person when signed out. It opens Settings, with the account on top. It isn't on trip, detail or sign-in screens. The bell for alerts stands to its left on Now and Lines.
- While a trip runs, a small **trip card** sits above the dock on every tab.
- The city is picked from the rider's location and can be changed in Settings. Without location, the app asks once.
- **iPhone Duo:** the menu stands in the column under the camera, on the right, folded or open in landscape, where iOS puts it. **Android:** a docked bar with a label on every tab.

---

## 4. iPhone screens

| # | Screen | What it does | States |
|---|---|---|---|
| 1 | Welcome | What Loopi does, location, notifications, city. Comes after the splash screen | Skippable. Works without location: "Choose a city instead" |
| 2 | Now | One stop's departures on a time line, the soonest lowest and biggest: minutes, line, direction, how sure we are. One button: "Catch the 17" | Loading, timetable only, offline, nothing leaving (the next three, "Wake me"). No location, or outside the city: its centre, and a note that says why. In another of our cities: "Switch city" |
| 3 | Stop | A sheet over the map: next departures, walking time, "Go here", "Full timetable" | No more today: tomorrow's first |
| 4 | Following a bus | One bus on the map: where it is, your stop, minutes, "Catch this bus" | Position lost |
| 5 | Plan a trip | From and To, saved places with their travel time, recent trips, leave now or later | Empty, offline |
| 6 | Search and pick on the map | Addresses, places and stops as you type, each with its travel time; or a pin | Nothing found, outside the city |
| 7 | Best routes | Fastest, less walking, fewer changes. The best route big, the others below; every ride drawn as a bar, with the route on the map | No route, timetable only, late |
| 8 | Step by step | Each walk and ride with stops and times. **Start trip** | Disrupted |
| 9 | Live trip | **Map** or **Stops**: next stop, minutes, ride bar, where to get off. "I missed it", "End trip". Then **Get off next**, full screen | Weak GPS, off the route, missed the bus |
| 10 | You're there | Time and distance; "Save this trip", "Way back" | |
| 11 | Lines | Search, your lines, then all lines, filtered by type: metro, tram, trolleybus, bus | Offline copy with its date |
| 12 | Line and timetable | The next buses at every stop, both directions, any day's timetable, "See it on the map" | No times that day |
| 13 | Alerts | Changes on your lines first, then the city: which lines, what happens, from when, and the city's own text | None announced; no data from this city (never "all as planned"); not started yet; text in another language; offline |
| 14 | Saved | Home, work and other places with their travel time; stops with live departures; lines; trips | Empty, offline, a stop the city has taken away |
| 15 | Settings | Opens from the profile circle. The account on top, then Loopi Plus, city, language, theme, time format, notifications, privacy, data sources, help | Signed out: "Join or log in" on top |
| 16 | Loopi Plus | What it adds, prices, restore | Store unavailable, already subscribed |
| 17 | Map | Stops and live buses around you; the selected bus or stop in a small card | No live buses, offline, too far out, another city |
| 18 | Join and log in | Apple, Google, or email and password; create an account, log in, forgotten password with an emailed code. "Not now" is always there | Email taken, wrong password, wrong or old code, too many tries, no emails, offline |
| 19 | Account | Name, email, password, connected Apple and Google, log out, delete account | Confirm before deleting, last changes not in the account yet, logged out from another phone |

The rules for route choice, missed rides, going off route and weak GPS carry over from the first app (section 6).

---

## 5. Beyond the app

### 5.1 Dynamic Island and Lock Screen

One Live Activity, for the live trip. The rider starts it with **Start trip**, or by following a single vehicle. When they leave the app it stays in the Dynamic Island, much as a music app does, and they can tap it to come back.

| Where | Shows |
|---|---|
| Compact island | The vehicle and its line on the left; minutes to the next step on the right |
| Minimal (another app's activity is running too) | Minutes as a plain number |
| Expanded (touch and hold) | Current step, next stop, stops left, a progress bar, arrival time |
| Lock Screen | The same as expanded, plus where to get off |
| "Get off next" | An alert with a clear shape and wording, a sound and a tap on the wrist |
| Ended | Arrival time, gone after a minute |

- It works on iPhones without a Dynamic Island through the Lock Screen.
- Times say Live or Timetable here too. When updates stop, it says so and never shows an old time as current.
- iOS lets an activity run for up to 8 hours and starts one only from the open app or a button the rider presses. Both suit a trip.

### 5.2 Apple Watch

A native watch app, plus the phone's Live Activity in the Smart Stack.

| # | Screen | Shows |
|---|---|---|
| W1 | Nearby | The nearest and saved stops with their next departures |
| W2 | Live trip | The step, next stop, stops left and arrival, with progress. Start and end |
| W3 | Get off | Full screen, with a tap on the wrist |
| W4 | Get me home | The best way home now, and Start |
| W5 | Trip map | The route and where the rider is |
| W6 | Complications and Smart Stack | Next departure at a saved stop; the trip while one runs |

- With the phone nearby, the phone tracks the trip and the watch shows it, to save the watch's battery.
- Without the phone, the watch gets departures and the trip by itself over Wi-Fi or mobile data. Tracking from the watch's own GPS is decided after a real test (plan, phase 6).

### 5.3 Widgets

- Next departures at a saved stop: small, medium and Lock Screen.
- Get me home: time to leave and the line.
- iOS limits how often widgets refresh, so they show clock times, not a live countdown that could be wrong.

### 5.4 Android and Wear OS (second app)

The same product, designed for its platform, not a copy of the iPhone app: Android's Live Update notification for the trip, home screen widgets, a Wear OS app with a tile and complications. The main screens are drawn in Figma; they are checked against the finished iPhone app when phase 8 starts.

---

## 6. Rules

### 6.1 Route planning

- Results combine walking, metro, tram, trolleybus, bus and, within a city's area, trains.
- **Best** is the earliest arrival, unless a route up to 5 minutes later has fewer changes or at least 300 m less walking. Of two that arrive together, the one that leaves later. To be there by a time, the same with the latest start. Other sorts: fastest, fewest changes, least walking.
- Nobody is sent more than 5 km on foot. When there is no good way soon, such as at night, the search goes a day ahead: the first bus in the morning is an answer.
- A stop with several poles is one place to go to. The last places the rider went to stay on the phone only.
- When nothing is found the app says that *we* found no way, never that nothing runs: a feed can have gaps.
- Where a city has live data, delays count in the plan.
- Trips between cities are out of the first release.

### 6.2 Live trip

- Steps move on by themselves: walk, wait, ride, change, arrive.
- **Off route:** more than 150 m away for over 60 seconds, once the trip should have begun, offers **New route** and **Keep going**.
- **Weak GPS:** a position less sure than 75 m or older than 30 seconds doesn't place the rider. Progress is estimated and marked so.
- **Missed it:** plans again from the stop, least waiting and walking first.
- A trip starts from a journey that begins within 90 minutes, or by catching one vehicle at a stop and saying where to get off. One trip runs at a time.
- Leaving the trip screen doesn't end the trip: a small card above the menu leads back to it.
- Tracking goes on with the screen locked and stops when the trip ends.
- **Simulated trip** (developer builds only): replays a route at 1×, 5× or 20×.

### 6.3 Notifications

Time to leave, get off next, arrived, disruption on a saved line. Each can be switched off. The first three exist and come only during a trip.

### 6.4 Privacy

- Location is used while the app is open or a trip runs. The rider's position during a trip stays on their devices, in memory: the running trip is kept in a file without it, and the file goes when the trip ends.
- Nearby and planning requests send a position to our API. It is not stored and not logged.
- For updates while the app is closed, the server keeps a push token and the trip's vehicles, never the rider's position, and deletes both when the trip ends.
- No advertising or tracking SDKs.
- Without an account, saved stops, lines and places stay on the device and in the rider's own iCloud when they use it.
- With an account, they are also kept on our server, so they follow the rider to other phones. Trips the rider makes and their position are never part of it.

### 6.5 Account

- **Optional.** Nothing in the app is locked behind it, and "Not now" is on the first sign-in screen.
- Sign in with Apple, Google, or email and password.
- It keeps saved stops, lines and places the same on every phone, iPhone or Android.
- Deleting the account removes it from our server for good; what is on the phone stays.
- **At the first sign-in** what is on the phone and what is in the account are put together: nothing is lost. When both have a home (or work, school, gym), the account's stays; the phone's is dropped if it is nearly the same spot, else it becomes an ordinary place named by its address.
- **After logging out** saved items stay on the phone. The question also offers "Log out and remove them here", for a phone that someone else gets: it first makes sure that the account has everything.
- **When the account ends the session** (a new password on another phone), the phone keeps its items and Settings asks to log in again.
- **Apple and Google** show only once they work: Apple needs the Apple Developer Program, Google its client IDs.
- We never tell anyone whether an email has an account: "If … has an account, a code is on its way".

---

## 7. Loopi Plus

Proposed, to be decided before phase 7. Prices are set after the test with riders.

| Free | Plus |
|---|---|
| Live departures, map, planning, timetables, alerts | Extra widgets and watch complications |
| Live trip with the Dynamic Island, Lock Screen and Watch | "Time to leave" alerts on a schedule |
| Three saved stops and lines | Unlimited saved items and routes |
| Next stop and get-off alerts | Themes and app icons |

- Safety and basic information are never behind Plus.
- No ads.
- Bought through Apple or Google. Loopi never sees card details.

---

## 8. Design direction

**Aura.** Soft coloured light behind glass, big thin numbers, and a bus with a face that says how sure we are. Chosen on 24 Dec 2026 from five concepts; it replaces "Friendly signage", the look before it. The designs are in the Figma file "Loopi mobile app": pages for iPhone, iPhone Duo, Apple Watch, Android with Wear OS, and the design system. Light and dark screens stand in separate areas.

### 8.1 Principles

1. **One main action per screen.**
2. **The answer first:** line, minutes, direction. Everything else is a tap away.
3. **Live means live.** Say how sure we are.
4. **Motion explains change.** If it only decorates, cut it. With reduce motion, fades.
5. **Never a blank wait:** skeletons, saved data, clear errors with a retry.
6. **Readable without colour.** Colour-blind riders must be able to tell everything apart: pair colour with a word, icon, shape or clear difference in lightness. Check new screens in greyscale.
7. **Feels at home on the platform:** system gestures, sheets, haptics, Dynamic Type.

### 8.2 Tokens

`design/tokens.json` holds every value: colours, spacing, corners, sizes, text styles, shadows and blurs. It is copied from the variables on the design system page, with the same names (without spaces: Figma's `alert/glow 1` is `glow1` under `alert`). The colours that carry a rule (a percentage is the opacity):

| Token | Light | Dark | Use |
|---|---|---|---|
| `text/ink` | `#1F1B33` | `#FFFFFF` | Main text, icons and minutes |
| `text/sub` | `#4B4563` | `#D3CCEB` | Second line of text, status words |
| `action/go` | `#1F1B33` | `#FFFFFF` | Main button, the selected day and filter, bus stops |
| `action/got` | `#FFFFFF` | `#1F1B33` | Text and icons on `action/go` |
| `ride/fill` | `#FF9E84` | `#FF8A6B` | **The ride:** progress bar, the route on the map, you, the destination |
| `ride/route` | `#F0481C` | `#FF8A6B` | A stronger coral for thin lines and small details. Not for text in the light theme |
| `ride/on` | `#1F1B33` | `#1F1B33` | Text, dots and outlines on coral or lime. Always dark |
| `bus/live` | `#E0EF4B` | `#E0EF4B` | Lime. **Only** a bus with a live position on the map |
| `surface/base` | `#F8F4FC` | `#100C22` | Screen background under the glows, and the plain background of map screens |
| `surface/glass` | `#FFFFFF` 60% | `#FFFFFF` 14% | Round buttons, search, quiet buttons |
| `surface/card` | `#FFFFFF` 60% | `#130D2B` 50% | Cards that hold small text |
| `surface/sheet` | `#FFFFFF` 88% | `#1C1638` 90% | The dock, and every panel over a map |
| `surface/edge` | `#FFFFFF` 95% | `#FFFFFF` 26% | The thin light border of every glass surface |
| `surface/line` | `#1F1B33` 14% | `#FFFFFF` 18% | Dividers |

Also there: `glow/1–4` and `background/*` for the light behind screens, `alert/*` for "Get off next", `map/*` for the map, `brand/*` for the Apple button.

Measured on 24 Dec 2026: main and second text keep at least 4.5:1 on the background and on each glow at its strongest, in both themes. Coral on the light map does not (1.8:1), so the route always has a dark outline there.

### 8.3 Style

- **Background:** soft, blurred light on every screen without a map. Maps are plain and flat, with no glows. "Get off next" and the splash screen have their own warm version.
- **Glass:** cards, buttons and the dock are glass with a thin light edge and no heavy outline. Our cards and buttons use the `surface` tokens on every iOS version, so tests can hold their contrast; the system's own bars and menus bring Liquid Glass by themselves (iOS 26 and later). The light behind a card is already soft, so it needs no blur of its own. The iPhone's dock is the system's tab bar, which marks the chosen tab with darker glass, not with our dark fill; so its icon is filled and the others are outlines.
- **Minutes are the biggest thing on the screen:** a plain thin number, never inside a ring.
- **The ride bar** is the only progress bar in Loopi, on every device: a soft tube with a coral fill, the bus riding inside, stops as plain dots, the last dot where the rider gets off. Solid coral is live, a dashed outline is timetable. The card around it stays small, so the map shows.
- **The bus** is the logo and has four faces: awake (live), asleep (no live data, or no buses), late (late or changed), happy (arrived). It sits in a glass circle. On lime or coral it is always dark, in the dark theme too.
- **On the map:** a live bus is a lime circle; a stop is a dark rounded square with someone waiting under a shelter, light in the dark theme, and a small plain square from far away. Never a bus icon for a stop.
- **Buttons:** one main button per screen, dark by day and white at night. Everything else is glass. Lime and coral are never buttons.
- **Status** is always an icon and a word: Live, "4 min late", Estimated, Timetable, No live data. In the app a scheduled time is called "Timetable". Live times count down in minutes; timetable times are clock times.
- **Selected** tabs and filters are filled dark with light text (the reverse at night), so they read without colour.
- **Vehicle types** differ by icon and word, not by colour.
- **"Get off next"** fills the screen: warm light, huge thin words, the stop's name and the happy bus.
- **Type:** Manrope (OFL), Light for big numbers, SemiBold and Bold for rows and titles. It has true Bulgarian and Ukrainian letters. Digits that change use tabular figures. Only the "loopi" wordmark is Nunito Black.
- **Icons:** Phosphor, Bold for actions, Fill for meaning. The bus stop icon is our own.
- **Sign-in:** the Apple and Google buttons keep their own logos and colours, as their rules ask, and all three buttons are the same size. A field's label always stays above it.
- **Dynamic Island and Watch:** on black, with white numbers and the coral ride bar.
- **App icon:** black bus on lime.
- **iPhone Duo:** nothing of ours goes in the top right corner, where the camera, clock and battery are. The profile circle comes first in the column under them. On screens with the menu, content ends before its column; without the menu, the bottom card and buttons use the full width. Open, it has two panes, with nothing to tap on the fold. SwiftUI's standard tab bar and toolbar do this by themselves.

---

## 9. Quality targets

| Area | Target |
|---|---|
| Start | Saved departures at once, fresh ones within 2 s on mobile data |
| Freshness | A live position reaches the phone within 15 s of the city publishing it |
| Smoothness | No visible stutter on the map with 200 vehicles |
| Battery | Under 5% an hour for a live trip on an iPhone, measured on a real ride |
| Offline | Saved stops, lines and the last timetables open without a connection |
| Accessibility | VoiceOver and TalkBack names, text up to 200%, 4.5:1 contrast, 44 pt targets (48 dp on Android) |
| Security | No secrets in the apps or the repository; rate limits on every route |

---

## 10. Before launch

- [ ] Licence or written permission for each city's timetable and live data, covering a paid app
- [ ] New timetable feeds for 2027, Varna's and Plovdiv's first
- [ ] Apple Developer Program membership
- [ ] A business or tax setup that can receive App Store income (ask an accountant)
- [ ] Hosting sized for four cities, with monitoring and a feed-age alarm
- [ ] Terms of use and a privacy policy
- [ ] Trademark and domain check for "Loopi"
- [ ] A test with real riders in all four cities
- [ ] App Store listing in Bulgarian and English

### Later

More Bulgarian cities · trains and trips between cities · one EU city with good open data · shared scooters and bikes · riders sharing their trip to fill gaps in live data, only with clear consent.

---

## 11. Risks

| Risk | Effect | Response |
|---|---|---|
| No permission for live data in Varna, Burgas or Plovdiv | Those cities launch with scheduled times | Ask now, in writing. The app is built so live data can be switched on per city |
| Varna's and Plovdiv's timetables end on 31 Dec 2026 | Times after that are estimates | Watch the national access point daily; keep the same-weekday fallback |
| A feed stops without warning | Wrong or missing times | Alarm on feed age; fall back to scheduled and say so |
| Moovit, Google Maps, Timey and transit.bg already serve these cities | Riders have no reason to switch | Win on the live trip, the Watch, honest times and design |
| Bulgaria is a small market | Low income | Keep running costs low; prove the app here, then expand |
| Two native apps for one person | Slow progress | iPhone and Watch first; Android only after the iPhone release |
| Four cities, metro and trams make a bigger routing graph | Slow or costly hosting | Measure memory in phase 1, before choosing hosting |

---

## 12. Definition of success

- In each of the four cities a rider sees what leaves nearby, plans a route, starts a trip, locks the phone and gets off at the right stop, guided by the Dynamic Island, the Lock Screen or the Watch.
- Nothing scheduled is ever shown as live.
- The app is on the App Store, with permission for every feed it uses.
