import LoopiCore
import LoopiDesign
import SwiftUI

/// One stop: how far it is, what the rider should know, and what leaves.
struct NowScreen: View {
    let city: City
    let stop: NearbyStop
    let place: NowModel.Place
    let answer: NearbyDepartures
    let refreshError: LoopiError?
    let now: Date

    @State private var catching: CatchRide?
    @Environment(MapModel.self) private var map
    @Environment(TripModel.self) private var trips
    @Environment(\.dynamicTypeSize) private var textSize

    /// Lower than this, the road has no room for what leaves.
    private static let roadNeeds: CGFloat = 480

    var body: some View {
        GeometryReader { geometry in
            ScrollView {
                VStack(alignment: .leading, spacing: Space.m) {
                    StopDistance(walkingMinutes: walkingMinutes)
                        .padding(.horizontal, Space.xl)
                    VStack(spacing: Space.s) {
                        WhereToBar(city: city)
                        PlaceNote(place: place, city: city)
                        DataNote(
                            city: city, answer: answer, refreshError: refreshError)
                    }
                    .padding(.horizontal, Space.l)
                    departures(isLow: geometry.size.height < Self.roadNeeds)
                }
                .padding(.bottom, Space.l)
                .frame(minHeight: geometry.size.height, alignment: .top)
            }
            .scrollIndicators(.hidden)
        }
        .safeAreaInset(edge: .bottom, spacing: 0) {
            // A running trip has its own card there.
            if let next, trips.live == nil {
                Button(.tripCatch(next.line)) {
                    catching = CatchRide(
                        departure: next, stop: stop.stop, pole: map.poles.ids(of: stop.id),
                        city: city)
                }
                .buttonStyle(.main)
                .controlSize(.large)
                .frame(maxWidth: 560)
                .padding(.horizontal, Space.l)
                .padding(.bottom, Space.s)
            }
        }
        .catching($catching)
    }

    /// The first one that the rider can still be in time for.
    private var next: Departure? {
        stop.departures.first {
            let left = $0.minutesLeft(at: now)
            return left > 0 && left < RoadScale.longest && left + 1 >= Double(walkingMinutes ?? 0)
        }
    }

    @ViewBuilder private func departures(isLow: Bool) -> some View {
        if !stop.leaves(within: RoadScale.longest, at: now) {
            NothingLeaving(stop: stop, now: now, timeZone: city.timeZone)
                .padding(.horizontal, Space.l)
                .frame(maxHeight: .infinity)
        } else if isLow || textSize >= .xxLarge {
            DepartureList(
                departures: stop.departures, now: now, timeZone: city.timeZone,
                walkingMinutes: walkingMinutes
            )
            .padding(.horizontal, Space.xl)
            .padding(.top, Space.s)
        } else {
            DepartureRoad(
                departures: stop.departures, now: now, timeZone: city.timeZone,
                walkingMinutes: walkingMinutes
            )
            .padding(.leading, Space.s)
            .padding(.trailing, Space.l)
        }
    }

    /// Only from where the rider really is.
    private var walkingMinutes: Int? {
        place == .nearRider ? stop.walkingMinutes : nil
    }
}
