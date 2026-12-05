# Loopi: Project Scope

> *Hop on. Loop in.*
> A public transport tickets and journey app for young people in Varna, Bulgaria.

Related documents: [implementation-plan.md](implementation-plan.md) · [tech-stack.md](tech-stack.md)

---

## 1. Overview

Loopi lets a rider find a route from A to B, see which ticket is the cheapest for that journey, buy it for one or several people, show it as a QR code, and follow their progress live along the way.

| | |
|---|---|
| **Type** | Portfolio project. Runs locally, not deployed or released. |
| **Platforms** | iOS and Android (Flutter) |
| **Backend** | Go |
| **City** | Varna, Bulgaria |
| **Languages** | English, Bulgarian |
| **Currency** | EUR |
| **Operator partner** | None. Fares are demo values and tickets are not valid on real vehicles. |

### 1.1 Target audience

- Pupils and students (about 15–26) who ride daily.
- Groups of friends travelling together.
- Young visitors who don't know the lines.

### 1.2 Goals

1. A rider goes from "Where to?" to a valid ticket in under a minute.
2. The app recommends the cheapest ticket and explains why.
3. An active ticket works without internet.
4. The app feels fast, friendly and modern, with motion that helps and doesn't distract.
5. The project shows solid engineering in Flutter and Go to anyone reviewing the portfolio.

### 1.3 Non-goals

- Real money, real fares or official ticket validity.
- Integration with Varna's operator systems or ticket validators.
- App Store or Google Play release, or production hosting.
- An admin web panel. Demo data is managed through seed files and command-line tools.
- Using any operator's name, logo or branding.

---

## 2. Brand

- **Name:** Loopi, from "loop", as in a transit line.
- **Logo ("Ring stop", chosen 4 Dec 2026):** a thick open ring with a stop dot in its gap, like a bus hopping on. It also reads as the "o" in loopi. The wordmark is "loopi" in Inter Extra Bold, and its i-dot is the same stop dot.
  - Light backgrounds: ink ring, lavender dot. Dark backgrounds and the app icon: lavender ring, lime dot, on ink.
  - Figma: components `Logo/Mark`, `Logo/Lockup` (Light and Dark) and `Logo/App icon` in "Loopi components". The other directions are in the "Logo concepts" section on the Core screens page.
- **Voice:** short, warm and direct. "You're covered." "Next stop is yours." No slang that will age badly.

> The name had a quick web search for clashing transit apps and none showed up. That is not a trademark or domain check. Do one before any public release.

---

## 3. User roles

| Role | Can do |
|---|---|
| **Guest** | Browse the map, lines, stops and plan routes |
| **Rider** (signed in) | Everything a guest can, plus buy, hold, share and claim tickets, and save places |
| **Inspector** | Everything a rider can, plus scan and check tickets |

The inspector role is assigned in seed data. It cannot be requested from inside the app.

---

## 4. Navigation

Bottom bar with four tabs: **Explore · Lines · Tickets · Me**.

- A floating **active ticket pill** shows on every tab while a ticket is active, with time left. One tap opens the QR.
- A **live trip bar** sits above the bottom bar while a trip is running.

---

## 5. Screens

### 5.1 Start

| # | Screen | Key elements | States and notes |
|---|---|---|---|
| 1 | Splash | Animated looping logo | Under 1.2 s; never blocks on network |
| 2 | Onboarding | 3 swipe cards (Plan, Pay, Ride), language switch, Skip | Shown once |
| 3 | Location permission | Plain explanation, Allow, Not now | App works without location; user picks A manually |
| 4 | Sign in / Create account | Email and password (plus name when creating), Google, Apple, "Continue as guest" | Wrong password, email already taken, locked after 10 wrong tries. Google and Apple are optional, see [tech-stack.md](tech-stack.md). No password reset yet |

### 5.2 Explore (home and planning)

| # | Screen | Key elements | States and notes |
|---|---|---|---|
| 6 | Map home | Map, my location, nearby stops, "Where to?" bar, saved place chips | No permission: centred on Varna |
| 7 | Place search | A and B fields, swap, suggestions, recents, saved, "Choose on map" | Empty, loading, no results, offline |
| 8 | Pick on map | Fixed centre pin, address preview, Confirm | Point outside service area |
| 9 | Route options | Cards with duration, departure, line badges, walking distance, price; sort chips; "Leave now / at / arrive by"; rider count | Skeleton loading; no route found |
| 10 | Route details | Map polyline, timeline of walk and ride legs, **best ticket card**, "Coming back today?", Buy, Start trip | Already covered by a ticket: shows "You're covered" |
| 11 | Live trip | Map follows rider, progress bar, current step, next stop, stops left, End trip | GPS weak, off route, missed stop, demo mode banner |
| 12 | Arrival summary | Duration, distance, ticket time left, "Save this route" | Bottom sheet |

### 5.3 Lines

| # | Screen | Key elements | States and notes |
|---|---|---|---|
| 13 | Line list | Search, Bus and Trolleybus filter, coloured line badges, favourites on top | Offline shows cached list |
| 14 | Line detail | Map with shape, direction switch, stop list, timetable, scheduled vehicle markers | Vehicles labelled **Scheduled** |
| 15 | Stop detail | Next departures with countdown, lines serving the stop, favourite, "Route from here" | No more departures today |

### 5.4 Tickets

| # | Screen | Key elements | States and notes |
|---|---|---|---|
| 16 | Ticket shop | Six ticket cards with price and duration, "Buy again" shortcut | Guest is asked to sign in at checkout |
| 17 | Riders and options | Rider stepper (1–8), "Activate now / later", live total | Week and month lock to 1 rider |
| 18 | Checkout | Order summary, payment method, "Demo payment" label, Pay | Processing, declined, network lost |
| 19 | Success | Short celebration, View ticket, Share | Skippable |
| 20 | My tickets | Tabs: Active, Ready, Expired; group stacks | Empty state with a call to buy |
| 21 | Active ticket | Rotating QR, countdown ring, ticket type, rider count, brightness boost | Works offline; expiring soon; expired |
| 22 | Share with friends | Pick how many tickets, claim QR, short code, link, pending list with Revoke | Only unactivated tickets |
| 23 | Claim a ticket | Scan or enter code, preview, Accept | Expired, already claimed, revoked |
| 24 | History and receipts | Purchases by month, receipt detail | Demo receipt, not a fiscal document |

### 5.5 Me

| # | Screen | Key elements |
|---|---|---|
| 25 | Profile | Name, avatar colour, quick links, ride stats |
| 26 | Saved places | Home, School, Gym and custom places |
| 27 | Payment methods | Demo card; Stripe test cards if enabled |
| 28 | Settings | Language, theme, notifications, reduce motion, location, delete account |
| 29 | Help and about | FAQ, demo disclaimer, map and data attributions |

### 5.6 Inspector

| # | Screen | Key elements |
|---|---|---|
| 30 | QR scanner | Camera view, torch, recent scans |
| 31 | Scan result | Large valid or invalid state, reason, ticket type, riders, time left, "Scanned before" warning |

---

## 6. Features and rules

### 6.1 Tickets

| Code | Ticket | Valid for | Demo price | Group purchase | Shareable |
|---|---|---|---|---|---|
| `M30` | 30 minutes | 30 min | €0.80 | Yes | Yes |
| `H1` | 1 hour | 60 min | €1.20 | Yes | Yes |
| `HALF` | Half day | 6 h | €2.00 | Yes | Yes |
| `DAY` | Full day | 24 h | €3.00 | Yes | Yes |
| `WEEK` | Week | 7 days | €10.00 | No | No |
| `MONTH` | Month | 30 days | €28.00 | No | No |

Prices are invented demo values stored in the database.

**Rules**

- All durations are rolling, counted from activation.
- A ticket covers all demo lines in the city.
- A ticket can be activated at purchase or later.
- Unactivated tickets expire 12 months after purchase.
- Activation needs internet. Showing an activated ticket does not.
- Week and month passes belong to one account. A second one bought while one is running waits in **Ready**.
- No refunds in the first version.

**Lifecycle**

```
Ready ──activate──▶ Active ──time runs out──▶ Expired
  │
  └──share──▶ Pending transfer ──claim──▶ Ready (friend)
                     │
                     └──revoke or 24 h──▶ Ready (sender)
```

### 6.2 Group tickets

- Buying for N riders creates N tickets linked as one group (maximum 8).
- **Keep:** the buyer shows one group QR covering all riders. Activating it activates every ticket they still hold in the group.
- **Send:** before activation, the buyer sends one or more tickets to friends by claim QR, short code or link. The friend needs an account.
- A claim can be used once, expires after 24 hours and can be revoked until claimed.
- An activated ticket cannot be transferred.

### 6.3 Journey planning

- A and B can come from search, current location, a saved place or a pin on the map.
- Results combine walking, bus and trolleybus.
- Sort options: **Fastest**, **Fewest changes**, **Least walking**.
- Time options: leave now, leave at, arrive by.
- Service area is Varna and the areas covered by the timetable feed.

### 6.4 Best ticket recommendation

**Inputs:** the travel windows (first boarding to last alighting, plus a 5-minute delay buffer), an optional return journey, number of riders, and tickets already held.

**Logic:**

1. Riders already covered by a held pass or active ticket cost nothing.
2. For the others, find the cheapest set of tickets that covers every travel window. A ticket must stay valid until the rider gets off.
3. On equal price, prefer fewer tickets, then longer validity.
4. Show the winner, the total and a one-line reason with the saving compared with the next best choice.
5. Separately, if recent spending is higher than a week or month pass, show a gentle tip.

**Examples** (demo prices)

| Journey | Recommendation | Why |
|---|---|---|
| One ride of 22 min | 30 min | Cheapest that covers it |
| One ride of 75 min | Half day | The 1 hour ticket is too short |
| Two rides of 25 min, 5 h apart | 2 × 30 min (€1.60) | Saves €0.40 over a half day |
| Three rides of 50 min across 10 h | Full day (€3.00) | Saves €0.60 over 3 × 1 hour |

### 6.5 Live trip tracking

- The rider's position is matched to the planned route and shown as progress.
- Steps advance automatically: walk → wait → ride → walk → arrived.
- Alerts: "Your bus is due", "Get off at the next stop", "You've arrived".
- **Off route:** more than 150 m away for over 60 seconds offers a new plan.
- **Weak GPS:** progress is estimated from the timetable and marked as estimated.
- Tracking continues with the screen locked, with a visible system notification. It stops when the trip ends.
- **Demo mode:** replays movement along the route at 1×, 5× or 20×, so the feature can be shown from anywhere.

### 6.6 Ticket QR and inspection

- The QR changes every 30 seconds, so a screenshot goes stale quickly.
- It can be checked with no internet on either phone.
- The inspector sees valid or invalid, the reason, ticket type, riders and time left.
- Scans are stored on the inspector's phone and synced later.

### 6.7 Notifications

All are local notifications on the device: ticket expiring (5 min before for short tickets, 1 day before for week and month), departure reminder, get off next stop, arrived. Each type can be switched off.

### 6.8 Accounts

- Sign in with an email and a password; Google and Apple are optional. No password reset in the demo yet.
- Guests are asked to sign in only when they need to (checkout, claim, save).
- Account deletion removes personal data.

---

## 7. Design direction

### 7.1 Principles

1. **One main action per screen.**
2. **Icons first, words close by.** Icons never stand alone for important actions.
3. **Thumb friendly:** main actions sit in the lower half.
4. **Motion explains change.** If it only decorates, cut it.
5. **Never a blank wait:** skeletons, cached data and clear errors with a retry.
6. **Colour only when it means something.** Screens are neutral (cloud or white cards with thin borders). Colour is kept for the main action, line badges and route lines, and status such as an active ticket. No tinted cards or coloured screen backgrounds for decoration.

### 7.2 Visual language

| Token | Value | Use |
|---|---|---|
| Lavender | `#B5A8FF` | Primary actions, brand (ink text on it) |
| Lavender deep | `#5A4BC2` | Accent text, icons and focus borders on light surfaces (`#CFC6FF` on dark) |
| Lavender soft | `#EFEBFF` | Selected tab, chips, info rows (`#2D2845` on dark) |
| Lime | `#DCF2A4` | Success, active ticket (ink text on it) |
| Peach | `#FFC2B8` | Warnings and expiry (ink text on it) |
| Ink | `#2A2738` | Text on light surfaces and on every pastel |
| Night | `#17151F` | Dark background (`#211E2C` raised) |
| Cloud | `#F8F6FB` | Light background |

The palette is pastel on purpose: soft fills, never bright, with ink text on every pastel. Pastels are fills, not text colours; text and icons on a surface use lavender deep. Error text on light surfaces uses `#C2362B`.

- Light and dark themes, following the system by default.
- **Inter** for all text, with Cyrillic for Bulgarian. Bold and extra bold headings give it energy; countdowns, prices and departure times use tabular figures so digits don't jump.
- **Phosphor** icons: *Regular* by default, *Fill* for the selected tab and active states, *Duotone* for ticket cards, onboarding and empty states.
- Corner radius 16–24. Soft, shallow shadows.
- The active ticket looks like a paper ticket: white, notches on both sides, a dashed tear line, the QR on top and the details below.
- Line badges use pastel versions of the timetable feed colours with ink text; route lines on the map use a slightly deeper shade so they stand out.
- Designs: the Figma file "Loopi mobile app" holds the core screens, the colour variables (light and dark), text styles and components. Its patterns are based on one reference app, Transit.
- All designs live on the one "Core screens" page.
- iPhone Duo (the "iPhone Duo" row on Core screens):
  - Open, the inner screen is 951 × 669 pt, held landscape. Screens split at the fold, with content or a list on the left and the map or details on the right. Nothing you can tap sits on the fold. The ticket uses the fold as its tear line: QR on the left, details on the right.
  - Closed, the outer screen is 466 × 678 pt. The phone layouts reflow to fit, with less map and the same parts.

### 7.3 Motion

| Moment | Animation | Length |
|---|---|---|
| Splash | Logo ring draws itself, then the stop dot drops into the gap | up to 1.2 s |
| Tap feedback | Small scale and haptic | 100–150 ms |
| Screen changes | Shared element from card to detail | 250–350 ms |
| Route appears | Line draws along the map | up to 600 ms |
| Active ticket | Countdown ring, slow background shimmer | continuous, subtle |
| Purchase success | Short burst, ticket flies into wallet | up to 1.2 s |
| Live trip | Position glides between updates | continuous |
| Loading | Skeleton shimmer | until loaded |

With **reduce motion** on, these become simple fades or still states.

### 7.4 UX targets

- Repeat purchase in 3 taps or fewer.
- Active ticket reachable in 1 tap.
- A first route result in 4 interactions or fewer from the home screen.

---

## 8. Quality requirements

| Area | Target |
|---|---|
| Startup | Cold start under 2.5 s on a mid-range Android phone |
| Smoothness | 60 fps minimum, no visible jank on map and ticket screens |
| Ticket screen | Opens in under 0.5 s with no network |
| Route planning | 95% of requests under 2 s on the local setup |
| API | 95% of non-planning requests under 200 ms locally |
| Accessibility | 48 dp touch targets, screen reader labels, text scaling to 200%, WCAG AA contrast, colour never the only signal |
| Offline | Active tickets, ticket list, line list and saved places stay available |
| Security | Signed tickets, argon2id password hashes, hashed refresh tokens, rate limits, secrets kept out of the repository |

### 8.1 Privacy

- Location is used only while the app is open or a trip is running.
- Location history is not stored on the server.
- Planning requests send A and B to the backend. Place search text goes to a third-party geocoder and map views to a third-party tile server.
- No advertising or tracking SDKs.

---

## 9. Data

| Data | Source | Notes |
|---|---|---|
| Lines, stops, timetables, shapes | [Varna GTFS feed on the Mobility Database](https://mobilitydatabase.org/feeds/gtfs/mdb-3606) | 40 bus and trolleybus routes. Checked 2026-12-04: dates run 2026-08-13 to 2026-12-31 and no license is shown. |
| Streets and places | OpenStreetMap | Attribution required |
| Live vehicle positions | None found | Estimated from the timetable |
| Fares | Invented demo values | Editable seed data |

Because the license is not shown, **the feed is never committed to the repository**. A script fetches it, and permission should be confirmed before any public deployment.

---

## 10. Release scope

### First version (v1)

Everything in sections 5 and 6, in English and Bulgarian, running locally, with simulated payments and optional Stripe test mode.

### Later

Student discounts · Loopi wallet balance · iOS Live Activities and Dynamic Island · home screen widgets · Apple Wallet and Google Wallet passes · streaks and badges · friends list for faster sharing · real-time vehicles if a feed appears · more cities.

---

## 11. Risks

| Risk | Effect | Response |
|---|---|---|
| Timetable feed ends 2026-12-31 | Planning returns nothing | Importer handles updates; date mapping to a matching weekday as fallback |
| Feed license unknown | Can't redistribute | Don't commit it; ask the operator before going public |
| No real-time data | Departures may differ from reality | Label as scheduled |
| GPS accuracy in streets | Wrong step detection | Tolerant thresholds, manual "I'm on board" button |
| Free map and search services change | Map or search stops working | Keep both behind our own interfaces |
| Scope is large for one person | Never finished | Phased plan with a usable result at each milestone |

---

## 12. Definition of success

- A reviewer can start the backend with one command and run the app.
- The full story works: plan → recommend → buy for 3 → send 1 to a friend → activate → scan as inspector → ride in demo mode → arrive.
- It works in both languages and both themes.
- The repository has tests, a clear README and a short demo video.
