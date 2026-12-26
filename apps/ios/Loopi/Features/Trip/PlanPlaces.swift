import LoopiCore
import LoopiDesign
import LoopiStore
import SwiftUI

/// The places a rider goes to most: their own, and where they went last.
struct PlanPlaces: View {
    let city: City
    /// Whether the rider goes from where they are, now: that is what the travel
    /// times are for. Else only the distance is true.
    let isFromHereNow: Bool
    let pick: (TripPlace) -> Void
    let pickOnMap: () -> Void

    @State private var times = TravelTimes(client: .ofTheApp)
    @ScaledMetric(relativeTo: .subheadline) private var width: CGFloat = 78
    @Environment(SavedStore.self) private var saved
    @Environment(RecentStore.self) private var recent
    @Environment(RiderLocation.self) private var location
    @Environment(\.scenePhase) private var scenePhase

    var body: some View {
        let own = saved.items.places(in: city.id)
        let last = recent.items.places(in: city.id)
        VStack(alignment: .leading, spacing: Space.l) {
            LazyVGrid(
                columns: [GridItem(.adaptive(minimum: width), spacing: Space.s)],
                spacing: Space.s
            ) {
                ForEach(own) { place in
                    tile(place.kind.icon, place.title, detail(of: TripPlace(place))) {
                        pick(TripPlace(place))
                    }
                }
                tile(.mapTrifoldFill, Text(.planOnMap), Text(.planOnMapPick), pickOnMap)
            }
            if !last.isEmpty { list(last) }
        }
        .task(
            id: Work(
                places: own.map(TripPlace.init) + last, isLocated: rider != nil,
                isWanted: isFromHereNow && scenePhase == .active)
        ) {
            guard isFromHereNow, scenePhase == .active else { return }
            await times.keepUpdating((own.map(TripPlace.init) + last).map(\.location)) { rider }
        }
    }

    private var rider: Coordinate? {
        location.position.flatMap { city.contains($0) ? $0 : nil }
    }

    private func tile(
        _ icon: Icon, _ name: Text, _ detail: Text?, _ action: @escaping () -> Void
    ) -> some View {
        Button(action: action) { PlaceTile(icon: icon, name: name, detail: detail) }
            .buttonStyle(.row)
    }

    private func detail(of place: TripPlace) -> Text? {
        if isFromHereNow, let time = times.known[place.location] {
            return Text(.timeMinutes(time.minutes))
        }
        return rider.map { Text(verbatim: $0.metres(to: place.location).distanceName) }
    }

    private func list(_ places: [TripPlace]) -> some View {
        VStack(alignment: .leading, spacing: Space.s) {
            HStack {
                LinesHeading(text: .planRecent)
                Spacer(minLength: Space.s)
                SmallLink(title: .planRecentClear) { recent.change { $0.clear(in: city.id) } }
            }
            VStack(spacing: 0) {
                ForEach(places, id: \.self) { place in
                    if place != places.first { RowLine() }
                    Button {
                        pick(place)
                    } label: {
                        PlanRow(place: place, detail: status(of: place), end: detail(of: place))
                    }
                    .buttonStyle(.row)
                }
            }
            .padding(.horizontal, 18)
            .padding(.vertical, Space.xs)
            .glassCard()
        }
    }

    /// Such as "Live, line 17", once we know.
    private func status(of place: TripPlace) -> PlanRow.Detail? {
        guard isFromHereNow, let ride = times.known[place.location]?.ride else { return nil }
        return .status(
            ride.status.kind,
            "\(ride.status.words), \(String(localized: .routeLines(ride.line)))")
    }

    private struct Work: Hashable {
        let places: [TripPlace]
        let isLocated: Bool
        let isWanted: Bool
    }
}
