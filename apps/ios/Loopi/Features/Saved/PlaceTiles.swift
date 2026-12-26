import LoopiCore
import LoopiDesign
import LoopiStore
import SwiftUI

/// The rider's places beside each other, with how long it takes to get there.
struct PlaceTiles: View {
    let city: City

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
                tile(.change(place), place.kind.icon, place.title, detail(of: place))
            }
            ForEach(missing, id: \.self) { kind in
                tile(.search(kind), kind.icon, Text(kind.name), Text(.savedAdd))
            }
            tile(.search(nil), .plus, Text(.savedAdd), Text(.savedAddPlace))
        }
        .task(id: Work(places: places, isLocated: rider != nil, isActive: scenePhase == .active)) {
            if scenePhase == .active { await times.keepUpdating(places) { rider } }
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
        if let minutes = times.minutes[place.id] { return Text(.timeMinutes(minutes)) }
        if let rider {
            let metres = Measurement(
                value: rider.metres(to: place.location), unit: UnitLength.meters)
            return Text(metres.formatted(.measurement(width: .abbreviated, usage: .road)))
        }
        return place.address.isEmpty ? nil : Text(verbatim: place.address)
    }

    private struct Work: Hashable {
        let places: [SavedPlace]
        let isLocated: Bool
        let isActive: Bool
    }
}
