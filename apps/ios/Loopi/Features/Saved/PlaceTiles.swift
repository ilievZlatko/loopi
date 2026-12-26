import LoopiCore
import LoopiDesign
import LoopiStore
import SwiftUI

/// The rider's places beside each other, with how long it takes to get there. A
/// tap plans a trip, or changes the place when the rider asked for that.
struct PlaceTiles: View {
    let city: City
    let isChanging: Bool

    @State private var times = TravelTimes(client: .ofTheApp)
    @ScaledMetric(relativeTo: .subheadline) private var width: CGFloat = 78
    @Environment(SavedStore.self) private var saved
    @Environment(RiderLocation.self) private var location
    @Environment(\.scenePhase) private var scenePhase

    var body: some View {
        let places = saved.items.places(in: city.id)
        LazyVGrid(
            columns: [GridItem(.adaptive(minimum: width), spacing: Space.s)], spacing: Space.s
        ) {
            ForEach(places) { place in
                if isChanging {
                    tile(.change(place), place.kind.icon, place.title, Text(.savedChange))
                } else {
                    NavigationLink(
                        value: RoutesPage(trip: Trip(to: .place(TripPlace(place))), city: city)
                    ) {
                        PlaceTile(
                            icon: place.kind.icon, name: place.title, detail: detail(of: place))
                    }
                    .buttonStyle(.row)
                }
            }
            ForEach(missing, id: \.self) { kind in
                tile(.search(kind), kind.icon, Text(kind.name), Text(.savedAdd))
            }
            tile(.search(nil), .plus, Text(.savedAdd), Text(.savedAddPlace))
        }
        .task(id: Work(places: places, isLocated: rider != nil, isActive: scenePhase == .active)) {
            if scenePhase == .active { await times.keepUpdating(places.map(\.location)) { rider } }
        }
    }

    /// Home and work, until the rider has them.
    private var missing: [SavedPlace.Kind] {
        [.home, .work].filter { saved.items.onlyPlace($0) == nil }
    }

    private var rider: Coordinate? {
        location.position.flatMap { city.contains($0) ? $0 : nil }
    }

    private func tile(_ step: PlacePage.Step, _ icon: Icon, _ name: Text, _ detail: Text?)
        -> some View
    {
        NavigationLink(value: PlacePage(step: step, city: city)) {
            PlaceTile(icon: icon, name: name, detail: detail)
        }
        .buttonStyle(.row)
    }

    /// The time when we know it, else how far it is, else where.
    private func detail(of place: SavedPlace) -> Text? {
        if let time = times.known[place.location] { return Text(.timeMinutes(time.minutes)) }
        if let rider { return Text(verbatim: rider.metres(to: place.location).distanceName) }
        return place.address.isEmpty ? nil : Text(verbatim: place.address)
    }

    private struct Work: Hashable {
        let places: [SavedPlace]
        let isLocated: Bool
        let isActive: Bool
    }
}
