import LoopiCore
import LoopiDesign
import SwiftUI

/// The next departures on their way to the stop: the soonest lowest and biggest.
struct DepartureRoad: View {
    let departures: [Departure]
    let now: Date
    let timeZone: String
    /// `nil` when we don't know where the rider is.
    let walkingMinutes: Int?

    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    private static let most = 4

    var body: some View {
        let scale = RoadScale(for: departures.map { $0.minutesLeft(at: now) })
        let coming = departures.filter { $0.minutesLeft(at: now) <= scale.minutes }
            .prefix(Self.most)
        RoadLayout(minutes: scale.minutes) {
            RoadParts(scale: scale)
            ForEach(Array(coming.enumerated()), id: \.element.id) { index, departure in
                DepartureView(
                    departure: departure, now: now, timeZone: timeZone,
                    walkingMinutes: walkingMinutes, place: .init(index: index)
                )
                // VoiceOver would go from top to bottom, the latest first.
                .accessibilitySortPriority(Double(-index))
                .roadPart(.departure(minutes: max(0, departure.minutesLeft(at: now))))
                .transition(.opacity)
            }
        }
        .accessibilityElement(children: .contain)
        .animation(reduceMotion ? nil : .smooth, value: now)
    }
}
