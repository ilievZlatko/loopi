import LoopiCore
import LoopiDesign
import LoopiMap
import SwiftUI

/// The trip on the map: the way, the rider's vehicle and the rider. It keeps up
/// with them until the rider moves the map.
struct LiveTripMap: View {
    let live: LiveTrip
    let moment: TripMoment

    @State private var focus: MapFocus
    @State private var status = MapStatus.loading
    @State private var isFollowing = true
    /// Where the map last went.
    @State private var shown: Coordinate?
    @Environment(TripModel.self) private var trips

    /// The map moves only when they have come so far, in metres.
    private static let step = 60.0

    init(live: LiveTrip, moment: TripMoment) {
        self.live = live
        self.moment = moment
        _focus = State(
            initialValue: MapFocus(
                on: moment.journey.legs.first?.path.points.first ?? live.city.center))
    }

    var body: some View {
        TransitMap(
            focus: focus, in: .ofTheApp, markers: markers, speech: speech, status: $status,
            choose: { _ in }, move: { if $0.isRidersChoice { isFollowing = false } }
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
        .overlay(alignment: .bottom) {
            HStack(alignment: .bottom, spacing: 0) {
                MapCredit()
                Spacer(minLength: 0)
                followButton
                    .padding(.trailing, Space.l)
                    .padding(.bottom, Space.m)
            }
        }
        .safeAreaInset(edge: .bottom, spacing: 0) {
            VStack(spacing: Space.s) {
                TripNotes(live: live, moment: moment, glass: .sheet)
                if let glance = trips.glance, !trips.offersNewRoute {
                    LiveTripCard(trip: glance).glassCard(.sheet)
                }
            }
            .frame(maxWidth: 480)
            .padding(.horizontal, Space.l)
            .padding(.bottom, Space.s)
        }
        .background { Rectangle().fill(.mapLand).ignoresSafeArea() }
        .onChange(of: place, initial: true) { follow() }
    }

    private var followButton: some View {
        Button {
            isFollowing = true
            shown = nil
            follow()
        } label: {
            Label {
                Text(.tripFollow)
            } icon: {
                IconView(.crosshair, size: 22)
            }
        }
        .buttonStyle(.round(on: .sheet))
    }

    /// The vehicle once they are in it, else the rider.
    private var place: Coordinate? {
        if case .ride = moment.step {
            return moment.vehicle?.location ?? trips.riderPlace
        }
        return trips.riderPlace
    }

    private func follow() {
        guard isFollowing else { return }
        guard let place else {
            if shown == nil, let start = moment.journey.legs.first?.path.points.first {
                shown = start
                focus = MapFocus(showing: moment.journey.legs.flatMap(\.path.points))
            }
            return
        }
        if let shown, shown.metres(to: place) < Self.step { return }
        shown = place
        focus = MapFocus(on: place, isGliding: true)
    }

    private var markers: MapMarkers {
        let ride = moment.step.ride
        let note = ride.map { ride in
            (
                ride.to.id,
                String(localized: .tripGetOffTime(ride.end.clockTime(in: live.city.timeZone)))
            )
        }
        return MapMarkers(
            vehicles: moment.vehicle.map { [$0] } ?? [], rider: trips.riderPlace,
            route: MapRoute(
                moment.journey, startsAtRider: live.trip.from == .rider,
                notes: note.map { [$0: $1] } ?? [:]))
    }

    private var speech: MapSpeech {
        MapSpeech(
            stop: { String(localized: .mapStopLabel($0.name)) },
            vehicle: { String(localized: .nowDepartureLabel($0.line, $0.destination)) },
            rider: String(localized: .mapYou))
    }
}
