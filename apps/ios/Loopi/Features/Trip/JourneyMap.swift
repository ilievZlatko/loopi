import LoopiCore
import LoopiDesign
import LoopiMap
import SwiftUI

/// A journey on the map. It moves only for another journey: after that the map
/// is the rider's.
struct JourneyMap: View {
    let journey: Journey?
    let trip: Trip
    let city: City
    /// Where the trip starts and ends: what to show before there is a journey.
    let ends: [Coordinate]
    /// Of the screen. When it changes, the map shows all of the journey again.
    let size: CGSize

    @State private var focus: MapFocus
    @State private var status = MapStatus.loading
    @Environment(MapModel.self) private var map
    @Environment(Navigator.self) private var navigator
    @Environment(RiderLocation.self) private var location

    init(journey: Journey?, trip: Trip, city: City, ends: [Coordinate], size: CGSize) {
        self.journey = journey
        self.trip = trip
        self.city = city
        self.ends = ends
        self.size = size
        _focus = State(initialValue: MapFocus(on: ends.first ?? city.center))
    }

    var body: some View {
        TransitMap(
            focus: focus, in: .ofTheApp, markers: markers, speech: speech, status: $status,
            choose: open, move: { _ in }
        )
        .overlay {
            if status == .loading { ProgressView() }
        }
        .overlay { MapTopFade() }
        .overlay(alignment: .top) {
            if status == .incomplete {
                MapIncompleteLabel { status = .loading }
                    .padding(.top, Space.s)
            }
        }
        .overlay(alignment: .bottomLeading) { MapCredit() }
        .onChange(of: Sight(journey: journey?.id, ends: ends.count, size: size), initial: true) {
            let places = journey.map { MapRoute($0, startsAtRider: false).points } ?? ends
            if !places.isEmpty { focus = MapFocus(showing: places) }
        }
    }

    private var markers: MapMarkers {
        MapMarkers(
            rider: location.exactPosition,
            route: journey.map { MapRoute($0, startsAtRider: trip.from == .rider) })
    }

    private var speech: MapSpeech {
        MapSpeech(
            stop: { String(localized: .mapStopLabel($0.name)) }, vehicle: \.line,
            rider: String(localized: .mapYou))
    }

    /// A stop leads to its timetable.
    private func open(_ marker: MapMarker?) {
        guard case .stop(let id) = marker,
            let stop = journey?.rides.lazy.flatMap({ [$0.from, $0.to] + $0.between })
                .first(where: { $0.id == id })
        else { return }
        navigator[navigator.tab].append(
            TimetablePage(stop: stop, ids: map.poles.ids(of: id), city: city))
    }

    private struct Sight: Hashable {
        let journey: Journey.ID?
        let ends: Int
        let size: CGSize
    }
}
