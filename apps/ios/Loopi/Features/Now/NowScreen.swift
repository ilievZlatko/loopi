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
