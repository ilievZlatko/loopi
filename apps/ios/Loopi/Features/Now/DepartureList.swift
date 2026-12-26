import LoopiCore
import LoopiDesign
import SwiftUI

/// The next departures under each other, the soonest on top: for very large
/// text and for a screen too low for the road.
struct DepartureList: View {
    let departures: [Departure]
    let now: Date
    let timeZone: String
    let walkingMinutes: Int?

    var body: some View {
        VStack(alignment: .leading, spacing: Space.xl) {
            ForEach(departures.filter { $0.minutesLeft(at: now) <= RoadScale.longest }) {
                DepartureView(
                    departure: $0, now: now, timeZone: timeZone, walkingMinutes: walkingMinutes,
                    place: .later)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}
