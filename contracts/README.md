# Contracts

What every platform agrees on.

- `openapi.json`: the API's description, made from its code by `make generate`. Every app's client is generated from it. Don't edit it by hand.
- `fixtures/trip/`: one journey (`journey.json`) and what the trip engine must answer for it (`cases.json`): progress along the route, next stop, alerts, boarding, off the route, arrival. The Swift and later the Kotlin tests read these files, so the engines can't drift apart. The numbers come from the old Expo app's tested code (git tag `expo-app-final`, `apps/mobile/src/features/trip/`).
- `fixtures/api/`: real answers of the API, for the clients' tests. Record one again when the answer changes.
