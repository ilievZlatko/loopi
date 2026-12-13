# Loopi: Project Scope

> *Hop on. Loop in.*
> A public transport tickets and journey app for young people in Varna, Bulgaria.

Related documents: [implementation-plan.md](implementation-plan.md) · [tech-stack.md](tech-stack.md)

---

## 1. Overview

Loopi opens on a map of where the rider is. They set where they are going, by typing an address or tapping the map, and Loopi suggests the most convenient way there with public transport and the cheapest ticket for it, ready to buy. Once they accept a route, Loopi follows their progress live. Tickets can also be bought on their own, for one or several people, and shown as a QR code. Line schedules can be looked up for any day.

| | |
|---|---|
| **Type** | A real app, meant for release on the App Store and Google Play. Built and tested locally first. |
| **Platforms** | iOS and Android (React Native with Expo) |
| **Backend** | TypeScript, NestJS, PostgreSQL |
| **City** | Varna, Bulgaria |
| **Languages** | Bulgarian, English, Ukrainian and German, picked in Settings (28); first launch follows the phone, else English. Stop and street names come in Cyrillic for Bulgarian and Ukrainian, Latin for English and German |
| **Currency** | EUR |
| **Operator partner** | None yet, and needed before launch. Until there is an agreement, fares are placeholders and tickets aren't valid on vehicles. |

### 1.1 Target audience

- Pupils and students (about 15–26) who ride daily.
- Groups of friends travelling together.
- Young visitors who don't know the lines.

### 1.2 Goals

1. A rider goes from "Where to?" to a valid ticket in under a minute.
2. The app recommends the cheapest ticket and explains why.
3. An active ticket works without internet.
4. The app feels fast, friendly and modern, with motion that helps and doesn't distract.
5. The code is solid enough to run in production: tested, secure and easy to change.

### 1.3 Non-goals

- Checking tickets inside Loopi. Inspectors check the QR with the operator's own equipment; Loopi documents the QR format and publishes its public signing keys. Integration with on-board validators is also out of v1.
- An admin web panel in v1. Products and fares are managed through seed files and command-line tools.
- Using an operator's name, logo or branding without its written permission.

Real fares, live payments and tickets accepted on board are goals, but they depend on an operator agreement. Section 10 lists what launch needs.

---

## 2. Brand

- **Name:** Loopi, from "loop", as in a transit line.
- **Brand colours:** soft lavender `#B4ABF0` with chartreuse `#E0EF4B` accents and black calls to action, on off-white (near-black in dark). Chosen 8 Dec 2026 from a reference the user picked, replacing the Activity-style neon green on black (earlier: electric blue `#2457F5`, soft lime `#B6E08E`; turquoise and yellow were tried).
- **Logo ("Bus buddy", chosen 7 Dec 2026):** a friendly bus seen from the front, built from a few rounded shapes: body, big windscreen, side mirrors, wheels, two headlights and a small smile. Simple enough to read at app icon size.
  - Light backgrounds: ink body, white windscreen. Dark and brand backgrounds: white body, see-through windscreen.
  - The wordmark is "loopi" in **Nunito Black** on every platform: rounded and playful, kept on purpose when the rest of the app moved to Inter. It is the only Nunito in the app.
  - App icon: the black bus (`#111111`) on flat chartreuse `#E0EF4B`, the same pair as the stop pins. Android uses the same as an adaptive icon, with a monochrome layer.
  - Figma: `Logo/Bus · Light`, `Logo/Bus · Dark`, `Logo/Mark`, `Logo/Lockup` (Light and Dark) and `Logo/App icon` in "Loopi components". Earlier directions are in the "Logo concepts" section on the Core screens page.
- **Voice:** short, warm and direct. "You're covered." "Next stop is yours." No slang that will age badly.

> The name had a quick web search for clashing transit apps and none showed up. That is not a trademark or domain check. Do one before release.

---

## 3. User roles

| Role | Can do |
|---|---|
| **Guest** | Browse the map, lines, stops and plan routes |
| **Rider** (signed in) | Everything a guest can, plus buy, hold, share and claim tickets, save places, and a profile with a photo |

---

## 4. Navigation

The app opens on sign-in (or the rider's last session), then lands on the map.

Bottom bar with five tabs: **Plan · Schedule · Tickets · Settings · Profile**. It floats as a frosted pill as wide as the cards over the map.

- **Plan** is the home: the map with A and B fields (screens 6–12).
- **Tickets** is for browsing ticket types and buying one without planning a route, plus the rider's own tickets (16–24).
- **Schedule** shows a line's timetable for a chosen day (13–15).
- **Settings** holds app settings (28–29), apart from the account.
- **Profile** (a plain user icon) holds the rider's account (25–27). Guests see why to sign in, with Sign in. Nothing sits in the top corner, so the A and B fields get the whole top of the map.
- A floating **active ticket pill** shows on every tab while a ticket is active, just above the tab bar: frosted glass with a green border, a countdown ring around a mint ticket icon, time left, the ticket and riders, and a Show button. One tap anywhere on it opens the QR (21). It's hidden on the QR screen itself and on screens with a bottom sheet (route options, route details); it shows during a live trip. Floating map buttons such as Locate move up above it.
- A **live trip bar** sits above the bottom bar while a trip is running.

---

## 5. Screens

### 5.1 Start

| # | Screen | Key elements | States and notes |
|---|---|---|---|
Order on first launch: splash, onboarding, sign in, location permission, then the map. Later launches go from the splash straight to the map while the session is valid, and to sign-in when it isn't.

| # | Screen | Key elements | States and notes |
|---|---|---|---|
| 1 | Splash | White bus logo and wordmark on the green brand gradient with a faint street pattern, like sign-in | Under 1.2 s; never blocks on network |
| 2 | Onboarding | 3 swipe cards (Plan, Pay, Ride), language switch, Skip | Shown once |
| 3 | Location permission | Plain explanation, Allow, Not now | Asked after sign-in, before the map. The app works without location; the rider sets A by hand |
| 4 | Sign in / Create account | Two separate full screens on the green gradient (not sheets). Logo on top; a frosted card with email and password (plus an optional name when creating, "Forgot password?" when signing in) and the main button; round Apple and Google buttons with their own logos under the card; a link to the other screen; "Continue as guest" on sign in. "Forgot password?" opens a screen in the same style: the email, then a 6-digit code from the email with a new password, which signs the rider in | Wrong password, email already taken, locked after 10 wrong tries, wrong or expired code. Google and Apple are optional, see [tech-stack.md](tech-stack.md), and fill in the profile from the provider (section 6.8) |

### 5.2 Plan (home, planning and live trip)

The map fills almost the whole screen. The A and B fields float over it at the top; results and trip details come up as a bottom sheet, so the map stays visible throughout.

| # | Screen | Key elements | States and notes |
|---|---|---|---|
| 6 | Map home | Full-screen map centred on the rider's location. At the top, a glass card with the A field ("From", set to **Current location**), the B field ("Where to?") and swap, across the full width; saved place chips below. Nearby stops are **bus stop pins** on the map (the nearest one labelled); tapping a pin opens the stop (15). Locate-me button | No permission: centred on Varna and A is empty |
| 7 | Place search | A and B fields, swap, **Current location** option, address suggestions as you type, recents, saved places, "Choose on map" | Empty, loading, no results, offline |
| 8 | Pick on map | For a rider unsure of the address: fixed centre pin, address preview, Confirm | Point outside service area |
| 9 | Route options | Shown as soon as B is set. The A and B card collapses to one line ("My location → Sea Garden", tap to edit, swap) across the full width. All routes are drawn on the map (the selected one in colour, the others faint). A sheet lists them, the most convenient first and marked **Best**; it opens at half height with three routes and rests small (just its header, the map in view), half or full height; opening a route expands it so Buy is in view, where the header, "Leave now / at / arrive by" and sort chips stay fixed, the list scrolls and ends with **Later departures**. Each card: duration, departure and arrival, a note (leave in, changes, least walking), the price of its best ticket, and a trip bar: walking minutes, then each ride as a coloured **line badge** (bus icon and number) with a bar in that line's colour. The Best card has a lime border. Every card ends with a chevron (›) to show it opens more; tapping a card opens its route details (10). The price is a chartreuse **Buy** button ("Buy €0.80") that buys the best ticket for one rider and starts the trip without opening details (route details has the riders stepper); screen readers get it as an action on the card | Skeleton loading; no route found. Already covered by a ticket: the card says "You're covered" instead of a price, with no Buy. A guest is asked to sign in at Buy |
| 10 | Route details | Map polyline, timeline of walk and ride legs with distances and stops and the wait at the stop before each ride ("Wait 4 min at the stop"), **ticket card** (best ticket, price each and total, and a **riders stepper** from 1 to 8), "Coming back today?", **Buy and start trip** ("Buy 2 tickets and start trip" for a group; **Start trip** when already covered) | A guest is asked to sign in at Buy. Week and month passes lock the stepper at 1 |
| 11 | Live trip | Starts when the rider buys the ticket for a route (or taps **Start trip** in route details with a ticket that covers it); the route sheet closes. Top card with the current step ("Walk to Letishte", "Take 409 at Letishte", "Get off at Katedralata"), arrival time and minutes left, and End trip. The map shows the whole trip: the travelled part in grey, the rest in the line's colour with dotted walks, a dot where the rider is (snapped to the route when they're within 150 m of it, by the timetable otherwise). The active ticket pill shows above the tab bar. Ends a minute after arrival. A ticket bought for a trip starts at once only when the first bus leaves within the 5-minute delay buffer, so it can't run out mid-ride. While riding, the card names the next stop and how many stops are left, and says "Get off at the next stop" before the rider's; "estimated" marks progress that comes from the timetable. On the other tabs a frosted **trip bar** above the ticket pill shows the step and next stop; a tap goes back to the map. Alerts "Line N is due" (2 min before), "Get off at the next stop" (as the bus leaves the stop before) and "You've arrived" are scheduled by the timetable when the trip starts and come sooner when the rider's position says so; each shows once. Developer builds replay the trip at 1×, 5× or 20× from chips over the map. From a minute before each ride leaves until it arrives, a card under the top card asks "Did you get on 409?" (it goes once the rider's position shows them riding): **I'm on board** stops asking; **I missed it** ends the trip and opens Route options again, now, from that stop (or from the rider when they've walked over 150 m away) to the same B, titled "Missed 409". There the ways on come with the least waiting and walking first (minutes to arrival count once, minutes standing or walking twice), each card says how long the wait and walk are, and the next bus of the same line from that stop is tagged "Next 409". Route cards elsewhere add the wait at changes to their note. Still to come: following the rider with the camera | GPS weak, off route, missed stop, simulated trip banner (developer builds) |
| 12 | Arrival summary | Top card with the destination and arrival time; the travelled route on the map ending in a check. Sheet: "You've arrived" (plus "N min earlier than planned" when true), stats tiles (trip time, distance by bus, walked), ticket time left with a hint when it covers another short ride, **Save route** and **Done**. Built: the sheet with the stats tiles, ticket time left and Done; Save route is still to come | Bottom sheet; the arrival motion becomes a fade with reduce motion |

### 5.3 Schedule

| # | Screen | Key elements | States and notes |
|---|---|---|---|
| 13 | Line picker | The Schedule tab's first screen. A search field for a line or stop (matching stops show above the lines, under "Stops"; one opens on the map with its sheet, 15); All, Bus and Trolleybus chips; "Favourites" on top: saved lines (badge, both terminals, how often it runs, next departure) and saved stops (next departures as small line badges with minutes); then "All lines" in one card, a row per line with its badge, terminals and vehicle type. Every row opens with a chevron. The ticket pill sits above the tab bar | Offline shows cached list. No favourites: the section is hidden |
| 14 | Line schedule | Back, the line badge with both terminals, vehicle type and frequency, and a favourite star. A direction switch ("To Sea Garden" / "To Cathedral"); day tiles like a calendar, weekday over the date (**Today** selected, then the next days), and a calendar button for any date (a month sheet from today on; a later day gets its own selected tile); "Show on map" with the line's shape and scheduled vehicle markers. The stops as a timeline in the line's colour with minutes from the first stop. Tapping a stop opens its departures for that day in place: next departure on top ("Next at 8:42 · in 3 min"), times grouped by hour, past times greyed, the next one in green, and "Whole day" for the rest | No service on the chosen day; days outside the timetable feed. Vehicles labelled **Scheduled** |
| 14b | Stop timetable (whole day) | Opens from "Whole day" on 14. Back, the stop name with the line badge and direction. The same day chips and calendar. A banner with the next departure ("Next at 8:42 · in 3 min") and the first and last bus. Then the whole day as a table, one row per hour with its minutes: past hours and times greyed, the current hour tinted, the next departure in green. Opens scrolled to the current hour | No service on the chosen day. Other days show no "next" banner, only first and last bus |
| 15 | Stop detail | A frosted sheet over the map with the stop's pin selected (opens from a stop on the map, or from a stop in a schedule). Stop name with distance and walking time, a favourite star and Close; the lines serving the stop as badges; "Route from here" (main action) and "Timetable"; "Next departures" marked "Scheduled times": line badge, destination, minutes and clock time, the soonest in green; "Full timetable" opens 14b. Drag up for more departures | No more departures today (shows tomorrow's first bus). The ticket pill is hidden while the sheet is open |

### 5.4 Tickets

For buying a ticket without planning a route first. The rider browses the ticket types, picks one and buys it. Their own tickets are on the same tab.

| # | Screen | Key elements | States and notes |
|---|---|---|---|
| 16 | Ticket shop | A plain light grey page (#E8E8E8; the usual dark background in dark, where the ticket paper is lifted to #27272C with a faint rim) under the paper tickets, which sit close to it with a compact shadow, so they stand out. The active ticket pill above the tab bar, as on the other tabs. A Buy / My tickets switch (My tickets is 20); a "Buy again" card with the last ticket and price; then the six tickets in a single column, each drawn as a paper ticket: corners and both ends of a dotted tear line cut out as round notches; a band in the ticket type's pastel with "LOOPI · VARNA", a Group or Personal tag, the big Loopi bus, the type's icon, name and what it suits; the price and how many riders on the stub below the tear. My tickets (20) uses the same tickets: facts and Activate or Show QR code on the stub, used ones faded grey with a stamp | Guest is asked to sign in at checkout. |
| 17 | Riders and options | A bottom sheet over the shop (tapping a ticket opens it). The ticket with what it suits and the price each, and Close. Riders with a stepper (1–8) and "Up to 8 on one QR. Send some to friends later." "When does it start?": Activate now or Keep for later, with a line saying when the time starts. The total with the breakdown (2 × €0.80) and "Continue to payment" | Week and month lock to 1 rider (stepper hidden, "Personal ticket" shown) |
| 18 | Checkout | The next step in the same sheet: Back, "Pay" and "Secure payment"; order summary (ticket × riders, when it starts, total); "Pay with": Apple Pay or Google Pay, saved cards with radio buttons, "Add a card"; "Pay €1.60" button; a note that the receipt goes by email | Processing, declined, network lost. A "Test payment" label while payments run in test mode |
| 19 | Success | The last step in the same sheet, with Close: a lime check badge with a few confetti dots, "You're all set", "Your tickets are in My tickets. Activate one when you get on."; the bought tickets (type, "Ready to use · not active yet", count chip); "Paid €1.60 with Apple Pay · receipt sent"; View tickets (opens My tickets) and "Share with a friend" (22) | Skippable. Tickets are not activated on purchase |
| 20 | My tickets | The My tickets side of the Tickets switch, one scrolling list instead of sub-tabs. The active ticket stays in the pill above the tab bar. First, a "Claim a ticket" card (23), so a code from a friend is easy to find. "Ready to use": unactivated tickets, with tickets of one type bought together shown as a stack with a count badge; each has Share (22) and Activate. "Recent": the last few used or expired tickets, greyed, with a Used or Expired tag. Then "All past tickets and receipts" opens history (24) | Empty state: ticket icon, "No tickets yet", Buy a ticket (switches to Buy). Activate asks to confirm, because the time starts then. While the rider's own ticket runs, a ready card says until when, links to it (Show ticket) and offers "Start for a companion" (not on week or month passes), which asks to confirm |
| 21 | Active ticket | Opens full screen from the ticket pill (no tab bar). "Your ticket" with "Show it when the inspector asks" and Close. A paper-style ticket card with a soft lime glow: the rotating QR on top (on white in dark mode too, for scanners), "New code in 24 s" and a short code to read out; a perforated edge with notches; then the ticket type, "Group ticket" or "Personal", an "Active" chip, Riders, From and Until, and a countdown ring with time left. "Brightness is up. Works offline." under the card | Works offline; expiring soon; expired. The countdown ring is red, and time left is always written beside it |
| 22 | Share with friends | A sheet over My tickets (from a card's Share or from 19): "Share tickets" with the ticket type and how many are ready, Close; "How many?" with a stepper and "You keep the other N"; a card with the claim QR (on white), "Or type this code in Loopi", the short code and "Works once · for 24 hours"; Share link (system share sheet); "Waiting to be claimed" with each pending share, when it was shared and until when, and Revoke; "Revoke an unclaimed ticket and it comes back to you." | Only unactivated tickets |
| 23 | Claim a ticket | Sheets over My tickets. Enter code: "Claim a ticket", "Type the code your friend sent you", a large code field, "7 letters and numbers. Works once.", Continue, then "or" and "Scan a claim QR". A claim link or a scanned QR skips to the preview: the sharer's avatar and first name ("Maria shared a ticket"), "Add it to your tickets and activate it when you get on.", the ticket (type, "1 rider · not active yet"), "Claim by" time, Add to my tickets and Not now | Expired, already claimed, revoked; guests are asked to sign in first |
| 24 | History and receipts | Opens from "All past tickets and receipts" on My tickets; Back and "History", Tickets tab selected. Purchases grouped by month with the month's total; each row: ticket and riders, date and payment method, amount, chevron. 24b Receipt: amount, "Paid" with date and time, lines (ticket × riders, ticket type), Total, Paid with, Order number; "Email the receipt" and "See these tickets" | No purchases yet. Fiscal receipt rules to confirm before launch |

### 5.5 Profile and settings

Profile (25) is a tab; 26–27 open from it and are for signed-in riders only. Settings is a tab, open to guests too.

| # | Screen | Key elements |
|---|---|---|
| 25 | Profile | The Profile tab. Guests see a card instead: "You're browsing as a guest", why to sign in (buy tickets, save places, keep them on any phone), and Sign in and Create account buttons. Back, "Profile" and Edit (name; photo from camera or gallery, or remove). A large photo or initials with a small button to change the photo, name and email. Ride stats in one card: trips, this month, money saved with passes. Links: Saved places (count), Payment methods, Ticket history. Then Sign out and, greyed, Delete account (asks to confirm and says what is deleted) |
| 26 | Saved places | Opens from Profile. Back and "Saved places". One card with Home, School, Gym and the rider's own places: icon, name and area, each opening an edit screen (name, icon, pick on map, delete). A dashed "Add a place" card. A hint that saved places show as shortcuts on Plan. The order is fixed: Home, School, Gym, then the rider's own, oldest first | No places yet: only "Add a place" with the hint |
| 27 | Payment methods | Opens from Profile. Back and "Payment methods". One card listing saved cards (brand, last four digits, expiry, a "Default" tag) and Apple Pay or Google Pay when the phone has it; each opens options (make default, remove). A dashed "Add a card". A lock note: cards are kept by the payment provider, Loopi never sees or stores the full number | No saved cards: only Apple Pay or Google Pay and "Add a card". Until launch, only test cards work: the list shows the payment provider's two test cards, the rider picks the default (checkout starts with it), and "Add a card" is off with a note |
| 28 | Settings | The Settings tab: app settings only (the account is the Profile tab). "Preferences" in one card: Language (Български, English, Українська, Deutsch), Time format (24-hour or 12-hour AM/PM; default 24-hour), Theme (System, Light, Dark), Notifications and Reduce motion as toggles, Location. "Help and about": Help and questions, Terms and privacy, Map and data sources (29). The app version at the bottom. Developer builds add simulated trip speed |
| 29 | Help and about | One screen for the three Help rows in Settings (each opens it at its section). The Loopi logo and version. "Common questions": questions that open in place to show the answer, then "Write to us". "Legal and data": Terms of use, Privacy policy, and Map and data sources with the map credit (© OpenStreetMap contributors, OpenFreeMap) and the timetable source |

### 5.6 Apple Watch

A small native watch app (watchOS, SwiftUI) that shows what the phone already knows. It always uses the dark look on black, with lime for the main action and the countdown. Designs: the "Apple Watch" row on Core screens (46 mm, 208 × 248 pt).

| # | Screen | Key elements |
|---|---|---|
| W1 | Home | The active ticket (countdown ring, time left, ticket and riders), then the nearest stop with its next three departures |
| W2 | Active ticket | A large countdown ring with minutes left, ticket and riders, "Until" time, Show QR |
| W3 | Ticket QR | The rotating QR on white with "New code in N s" and the short code; brightness up |
| W4 | Departures | The next departures at the nearest or a favourite stop: line badge, destination, time, minutes |
| W5 | Live trip | "Get off next" card in lime with the stop, minutes and progress, arrival time and ticket time left, End trip. The "get off next" alert taps the wrist |
| W6 | Smart Stack and complications | A Smart Stack widget with ticket time left; a circular complication with the minutes left and a rectangular one with the next bus at a favourite stop |

Buying, sharing and planning stay on the phone. Without the phone nearby the watch still shows the active ticket and its QR, using its own device key (tech stack, section 7).

### 5.7 Live Activities and Dynamic Island (iOS)

Two Live Activities, shown in the Dynamic Island and on the Lock Screen (and in the Apple Watch Smart Stack). Designs: the "Live Activities" row on Core screens. The island is always black with lime; the Lock Screen card uses the light or dark glass.

| Activity | States |
|---|---|
| Active ticket | Starts on activation, ends when the ticket expires. Compact: ticket icon, minutes left and a small ring. Minimal (when another app's activity shares the island): the ring with the ticket icon. Last 5 minutes: the same in coral. Expanded (long press): ticket and riders, minutes left, a time bar from start to end, Show QR (opens the active ticket). Lock Screen: ring with minutes, "N min left", ticket and riders, "Until" time, Show QR |
| Live trip | Starts with a live trip, ends a minute after arrival. Compact: line badge and minutes to the next stop. Expanded: line and destination, arrival time, next stop with minutes, stop progress, ticket time left. "Get off next" alert: a lime card with the stop, "in 1 min · press the stop button" and arrival time. Arrived: a check and the arrival time. Lock Screen: the same as expanded, plus "Get off at …" |

On Android the same data shows as an ongoing notification.

---

## 6. Features and rules

### 6.1 Tickets

| Code | Ticket | Valid for | Placeholder price | Group purchase | Shareable |
|---|---|---|---|---|---|
| `M30` | 30 minutes | 30 min | €0.80 | Yes | Yes |
| `H1` | 1 hour | 60 min | €1.20 | Yes | Yes |
| `HALF` | Half day | 6 h | €2.00 | Yes | Yes |
| `DAY` | Full day | 24 h | €3.00 | Yes | Yes |
| `WEEK` | Week | 7 days | €10.00 | No | No |
| `MONTH` | Month | 30 days | €28.00 | No | No |

Prices are placeholders stored in the database until the operator confirms the real fares.

**Rules**

- All durations are rolling, counted from activation.
- A ticket covers all lines in the city.
- A ticket can be activated at purchase or later.
- Unactivated tickets expire 12 months after purchase.
- Activation needs internet. Showing an activated ticket does not.
- One ticket at a time for the rider's own ride: while it runs, another can start only for a **companion** (someone riding with them), never for the rider. Once it expires, the next one can start.
- Tickets bought with "Activate now" while the rider's own ticket runs wait in **Ready** instead, and checkout says so.
- A ticket started for a companion is marked as theirs. It doesn't cover the rider and doesn't stop the rider starting their own.
- Week and month passes belong to one account: they can't be started for a companion.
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

- A starts as the rider's current location when location is allowed. A and B can come from address search, current location, a saved place or a pin on the map.
- Results combine walking, bus and trolleybus.
- Results are a list with the most convenient route first, marked **Best**: the earliest arrival, unless a route arriving up to 5 minutes later has fewer changes or at least 300 m less walking. Each result shows its best ticket (section 6.4) and can be bought from the list.
- Sort options: **Best** (default), **Fastest**, **Fewest changes**, **Least walking**.
- Accepting a route ("Start trip") starts live tracking (section 6.5).
- Time options: leave now, leave at, arrive by.
- Service area is Varna and the areas covered by the timetable feed.

### 6.4 Best ticket recommendation

**Inputs:** the travel windows (first boarding to last alighting, plus a 5-minute delay buffer), an optional return journey, number of riders, and tickets already held.

**Logic:**

1. Riders already covered by a held pass or active ticket cost nothing.
2. For the others, find the cheapest set of tickets that covers every travel window. A ticket must stay valid until the rider gets off.
3. On equal price, prefer fewer tickets, then longer validity.
4. Show the winner, the total and a one-line reason with the saving compared with the next best choice.
5. Separately, if recent spending is higher than a week or month pass, show a gentle tip: the rider's own single tickets in the last 30 or 7 days, with this one, against the month or week price (month first). Purchases for several riders don't count, since passes are personal.

**Examples** (placeholder prices)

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
- **Off route:** more than 150 m away for over 60 seconds offers a new plan: a card under the trip card with **New route** (from where the rider is, to the same B, the easiest ways first, titled "New route from here") and **Keep going**, which stops asking until they are back on the route.
- **Weak GPS:** a fix less sure than 75 m or older than 30 seconds does not place the rider; progress is estimated from the timetable and marked as estimated, and it neither raises nor clears an off-route offer.
- Tracking continues with the screen locked, with a visible system notification. It stops when the trip ends.
- **Simulated trip (developer builds only):** replays movement along the route at 1×, 5× or 20×, so the feature can be tested from anywhere.

### 6.6 Ticket QR and checking

- The QR changes every 30 seconds, so a screenshot goes stale quickly.
- It can be checked with no internet on either side.
- Checking happens outside Loopi, in the operator's tools. Loopi documents the QR format and publishes the public signing keys; a checker sees valid or invalid, the reason, ticket type, riders and time left.
- In development a command-line verifier stands in for the operator's tools.

### 6.7 Notifications

All are local notifications on the device: ticket expiring (5 min before for short tickets, 1 day before for week and month), departure reminder, get off next stop, arrived. Each type can be switched off: Settings has Trip alerts and Ticket ending. A warning covers companion tickets too, and goes when its ticket ends early or is shared.

### 6.8 Accounts

- Sign in with an email and a password; Google and Apple are optional. "Forgot password?" emails a 6-digit code that works for 15 minutes; a link needs a web page the app doesn't have yet.
- With Google or Apple, the new account takes its name, email and, from Google, the profile photo from the provider. Apple shares the name only on the first sign-in and never a photo. The rider can change all of it later.
- A rider can add a profile photo from the camera or gallery, or remove it. It is resized on the phone, stored by our backend, and shown in the avatar. Without a photo the avatar shows the rider's initials.
- Guests are asked to sign in only when they need to (checkout, claim, save, favourites): a short sheet says why, with Sign in and Not now, so declining leaves them where they were.
- Account deletion removes personal data, the photo included.

---

## 7. Design direction

### 7.1 Principles

1. **One main action per screen.**
2. **Icons first, words close by.** Icons never stand alone for important actions.
3. **Thumb friendly:** main actions sit in the lower half.
4. **Motion explains change.** If it only decorates, cut it.
5. **Never a blank wait:** skeletons, cached data and clear errors with a retry.
6. **Colour only when it means something.** Inside the app, screens are neutral: off-white with white cards (near-black with dark grey cards in dark). Black (white in dark) is for the main action and the selected tab, lavender for selections, the Best route and the countdown ring, chartreuse for stop pins, and line colours for line badges and route lines. The brand screens (splash, sign in, create account) are the exception: a misty blue-grey background with grey see-through cards.
7. **Readable without colour.** Colour-blind riders must be able to tell everything apart. Colour is never the only signal: every state also has a word, an icon, a shape or a clear difference in lightness. Selected day tiles and filter chips have no ring (the user's call): their lavender fill is darker than the white or clear ones and their text is bolder ink; the next departure and the route sort chips keep an ink ring. Ticket types have their name and icon; lines have their number; status is a word (Active, Ready, Used). Check new screens in greyscale.

### 7.2 Visual language

Soft, light and rounded (chosen 8 Dec 2026 from a reference the user picked, replacing the Activity-inspired dark look): off-white screens and white cards, near-black type in Inter, thin outline icons, a soft lavender for the brand, chartreuse only as a faint glow on the brand screens, and black call-to-action bars. Light and dark follow the phone. Generous radii. Playful but not cartoonish.

| Token | Light | Dark | Use |
|---|---|---|---|
| `primary` (lavender) | `#B4ABF0` | `#B4ABF0` | Selections (sort chips, ticket chips), the Best badge and border, switches that are on (black `ink` text on it) |
| `primaryText` | `#5A4EC2` | `#CFC8FA` | Accent text and icons |
| `primarySoft` | `#ECE9FC` | `#26233A` | Chips, selected rows, icon circles |
| `accent` (chartreuse) | `#E0EF4B` | `#E0EF4B` | Stop pins on the map (black bus on it), positive action buttons (Buy, Pay, Activate, Start trip; ink label) and the faint glow on the brand screens. Never text |
| `onAccent` | `#111111` | `#111111` | Icons on chartreuse |
| `cta` / `onCta` | `#111111` / `#FFFFFF` | `#F4F4F2` / `#111111` | Main action bars (continue, sign in, retry), the selected tab, Show on the ticket pill. Actions that commit something good use `accent` |
| `coral` | `#F2654F` | `#FF7A69` | Warnings and expiry |
| `danger` | `#BE2F25` | `#FF5A4F` | Errors (4.5:1 or more on every background) |
| `ink` | `#111111` | `#111111` | Text on lavender |
| `text` / `textMuted` | `#111111` / `#66666C` | `#F4F4F2` / `#9C9CA3` | Body text, secondary text |
| `bg` | `#E9E9E4` | `#0E0E10` | Screen background |
| `surface` | `#FFFFFF` | `#1A1A1D` | Cards and the route sheet |
| `field` | `#EEEEEA` | `#242427` | Text fields, quiet buttons |
| `line` | `#DADAD4` | `#2A2A2E` | Borders and dividers |
| `glass` | white 90% | `#1A1A1D` 90% | Cards over the map |
| `tabBar` | white 66% | `#1A1A1D` 66% | The floating tab bar: frosted glass (this tint over a background blur, thin light rim), icons only, the selected tab in a `cta` circle. Android without blur shows the tint alone |
| `ring` | `#8C80DD` → `#B4ABF0`, lavender track | same | The ticket's countdown ring |
| `lineColors` | Apple's system colours: red `#FF453A`, orange `#FF9F0A`, yellow `#FFD60A`, green `#30D158`, mint `#63E6E2`, teal `#40CBE0`, cyan `#64D2FF`, blue `#0A84FF`, indigo `#5E5CE6`, purple `#BF5AF2`, pink `#FF375F`, grey `#98989D` | same | Routes on the map and ride bars. Each line's timetable colour is matched to the nearest by hue. Line badges use a soft tint of it (22% on white) with ink text |

- **Brand background** (splash, sign in, create account, password reset): misty blue-grey from `#B4B7CB` at the top to `#3D4259` at the bottom, a lavender glow on the right, a faint chartreuse glow on the left and a faint street pattern. In dark mode a deeper, night-time version: `#3A3D52` to `#0E0E14`, a dimmer lavender glow (`#8F84E0`) and a fainter chartreuse one; the native splash is `#2A2C3D`. White type; cards and fields are grey and see-through (white 14–16%) with a thin light rim; the call to action stays black. In code the brand screens take a `brand` theme (`useTheme()` and the CSS variables), so components need no special cases.
- **Native launch screen:** `#9C9FBA`, the brand background's middle, with the light bus, so it flows into the splash.
- **Call to action:** a fully round bar, 56 high, black (white in dark) with the label centred.
- **Tab bar:** floating and centred, just wide enough for its tabs: a frosted glass pill (white tint, dark grey in dark) with five 52-point round tabs side by side, no space between them (Plan, Schedule, Tickets, Settings, Profile), each a thin Phosphor icon with its name for screen readers only. The selected tab sits in a solid black circle (white in dark) with its icon filled; the pill slides to a newly selected tab, at once with reduce motion. Profile lives in the tab bar, not as an avatar on the screens.
- **Map:** Loopi's own minimal style on OpenFreeMap tiles: light grey land (`#ECECE9`) with white streets and a soft edge, blue-grey water and quiet grey names in the rider's language. In dark, a night map: slate-blue land (`#36455C`), streets as lighter bands, deep navy water (`#243149`) and blue-grey names. Bus and trolleybus stops show from street zoom as chartreuse drop pins holding the Loopi bus, over a dot on the stop (`assets/map/stop-pin.svg`, rendered to PNG at 1–3×), with their names close up; where pins would overlap fewer show until you zoom in, and they step aside while routes show.
- **Route cards** are white (dark grey in dark) on the route sheet; the Best card has a lavender border.
- **Sheets** (the route, stop, live trip and arrival sheets over the map, and the modal sheets such as place search, riders, checkout and sharing) are glass, so what is behind shows faintly through: white at 90% with a thin white rim in light; dark grey `#1A1A1D` at 88% with a thin white rim (8%) in dark.
- **Tab switches** (Buy / My tickets, the line direction, Activate now / Keep for later) are a pill: a white track (dark grey `#1A1A1D` in dark) with the selected tab black (white in dark) and the others in muted text. On a white panel the track is the field grey. Filter and day chips stay lavender when selected.
- **Countdown ring:** a thick, round-ended lavender arc that deepens along its length, over a faint lavender track.
- **Type: Inter** (chosen 8 Dec 2026, replacing SF Pro on iOS and Nunito on Android), bundled from Google Fonts, with Cyrillic. Light for big titles and numbers, Regular for text, Medium and Semibold for labels and buttons. The `Text` component picks the file from the weight. Countdowns, prices and departure times use tabular figures so digits don't jump. The wordmark alone stays Nunito Black.
- **Phosphor** icons: *Light* (thin outline) in the tab bar, *Regular* elsewhere, *Fill* for the selected tab and active states, *Duotone* for ticket cards, onboarding and empty states. Apple and Google sign-in buttons use those companies' own logos (Apple in black, Google's four-colour G), as their guidelines ask.
- Corner radius 16–32 (fields 18, cards 28, sheets 32, pills fully round). Shadows are soft and only lift floating things (the tab bar, the ticket pill).
- The active ticket looks like a ticket: a dark card with notches on both sides and a dashed tear line, the QR on top on a white square (so readers can scan it), the details and the ring below.
- **Line badges** show a bus icon and the line number on a soft version of the line's colour, with ink text, so a number always reads as a bus line. Colours come from the timetable feed (softened); when a feed colour is missing or two lines in one trip look alike, the app picks from a fixed palette so lines in one trip always differ. The ride bar in trip bars and the route line on the map use a deeper shade of the same colour.
- Designs: the Figma file "Loopi mobile app" holds the core screens, the colour variables (modes Light, Dark and Brand, for the brand screens), the Inter text styles, the glass and glow effects and the components. The look was inspired by a Dribbble bus booking shot and the Structured app; the flow is our own.
- All designs live on the one "Core screens" page.
- iPhone Duo (the "iPhone Duo" row on Core screens):
  - Open, the inner screen is 951 × 669 pt, held landscape. Screens split at the fold (x = 475): the list or content column on the left half (from x = 16), the map or details on the right half, and a floating vertical tab rail (the frosted tab bar standing upright, the selected tab in a black circle) low on the right edge, 16 from the edge and 88 from the bottom, under the right thumb. The right panel and the map's Locate button stop short of the rail. On Plan the map runs under both halves, the cards floating over the left one, and routes, a tapped stop and the rider centre in the right half. (Figma draws the rail centred on the left edge; the app moved it on 11 Dec 2026.) The ticket pill sits at the bottom of the left column; the tabs other than Plan keep to the column. Bottom sheets become a panel on the right half (Riders and options, Checkout, Success, Share, Claim), and a list item opens its detail there (a line's schedule, a receipt, Profile and the other Settings screens; My tickets shows the active ticket). Route options always show the full list. Nothing you can tap sits on the fold. The active ticket uses the fold as its tear line: QR on the left, details on the right; the card fills the screen below the title, 20 from the sides and the bottom. The QR code grows to fill its half (bigger scans more easily); the details half has the ticket type's pastel band as on My tickets ("LOOPI · VARNA", Active, the bus, the type and riders), a large countdown with the time left, From and Until, and the brightness note at its foot. All 26 open layouts are drawn, light and dark.
  - Closed, the outer screen is 466 × 678 pt. The tab rail stays where it is when open (low on the right edge, 16 from the edge and 88 from the bottom), so the tabs don't move as the Duo folds; the content keeps to one column from x = 16 that stops short of the rail (354 wide), with the ticket pill at its bottom. (Figma draws a bottom tab bar and a 434 column here; the app changed it on 11 Dec 2026.) Upright phones keep the floating tab bar at the bottom; the rail shows on screens at least 0.6 as wide as they are tall. Otherwise the phone layouts reflow to fit: sheets start lower so some map shows, and the active ticket card shrinks to fit. Drawn for Plan home, Route options, Tickets, Checkout, Active ticket and Schedule; other screens follow the same rules.

### 7.3 Motion

| Moment | Animation | Length |
|---|---|---|
| Splash | The bus bounces in and its lights blink on, then the wordmark fades up | up to 1.2 s |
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
- A profile photo is visible only to its owner and is deleted with the account.
- Planning requests send A and B to the backend. Place search text goes to a third-party geocoder and map views to a third-party tile server.
- No advertising or tracking SDKs.

---

## 9. Data

| Data | Source | Notes |
|---|---|---|
| Lines, stops, timetables, shapes | [Varna GTFS feed on the Mobility Database](https://mobilitydatabase.org/feeds/gtfs/mdb-3606) | 40 bus and trolleybus routes. Checked 2026-12-04: dates run 2026-08-13 to 2026-12-31 and no license is shown. |
| Streets and places | OpenStreetMap | Attribution required |
| Live vehicle positions | None found | Estimated from the timetable |
| Fares | Placeholders until the operator shares the real ones | Editable seed data |

Because the license is not shown, **the feed is never committed to the repository**. A script fetches it, and the license must be confirmed before release.

---

## 10. Release scope

### First version (v1)

Everything in sections 5 and 6, in English and Bulgarian. Built and tested locally with the fake payment provider and Stripe test mode.

### Before launch

- An agreement with Varna's operator: real fares, and tickets accepted on board and by its inspectors.
- Permission to use the timetable feed.
- Live payments (Stripe live keys, kept out of the repository), and fiscal receipts if the law requires them.
- Production hosting, backups and monitoring.
- Terms of use and a privacy policy.
- A trademark and domain check for the name.
- App Store and Google Play listings and review.

### Later

Other ways to travel in route results: trains, rentable e-scooters and bikes, taxis and ride-hailing · student discounts · Loopi wallet balance · home screen widgets · Apple Wallet and Google Wallet passes · streaks and badges · friends list for faster sharing · real-time vehicles if a feed appears · more cities.

---

## 11. Risks

| Risk | Effect | Response |
|---|---|---|
| Timetable feed ends 2026-12-31 | Planning returns nothing | Importer handles updates; date mapping to a matching weekday as fallback |
| Feed license unknown | Can't redistribute or launch | Don't commit it; ask the operator for permission before release |
| No operator agreement | Tickets can't be used on board | Talk to the operator early. Planning, schedules and live trips are useful without tickets |
| No real-time data | Departures may differ from reality | Label as scheduled |
| GPS accuracy in streets | Wrong step detection | Tolerant thresholds, manual "I'm on board" button |
| Free map and search services change | Map or search stops working | Keep both behind our own interfaces |
| Scope is large for one person | Never finished | Phased plan with a usable result at each milestone |

---

## 12. Definition of success

- A developer can start the backend with one command and run the app.
- The full story works: plan → recommend → buy for 3 → send 1 to a friend → activate → show the QR (checked by the development verifier) → ride (simulated in development) → arrive.
- It works in both languages and both themes.
- The repository has tests and a clear README.
- Every item in "Before launch" (section 10) is done or has a date.

