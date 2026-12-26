import LoopiCore
import LoopiDesign
import SwiftUI

/// A walk to a stop or to the end of the journey.
struct WalkStep: View {
    let walk: JourneyWalk
    /// The name of where it leads.
    let to: String
    /// The minutes there until the vehicle comes.
    let wait: Int
    let startsHere: Bool
    let city: City
    let clock: CGFloat

    var body: some View {
        StepRow(
            clock: clock, start: startsHere ? walk.start.clockTime(in: city.timeZone) : nil
        ) {
            WalkDots(axis: .vertical)
        } words: {
            VStack(alignment: .leading, spacing: 2) {
                Text(.routeWalkTo(to))
                    .textStyle(.rowBold)
                HStack(alignment: .firstTextBaseline, spacing: Space.xs) {
                    IconView(.personSimpleWalkFill, size: 17, growsLike: .subheadline)
                    Text(verbatim: details)
                        .textStyle(.smallSemiBold)
                }
                .foregroundStyle(.textSub)
            }
            .frame(minHeight: 64, alignment: .topLeading)
            .accessibilityElement(children: .combine)
        }
    }

    private var details: String {
        let minutes = max(1, Int((walk.end.timeIntervalSince(walk.start) / 60).rounded()))
        var words = [
            String(localized: .timeMinutes(minutes)), Double(walk.metres).distanceName,
        ]
        if wait > 0 { words.append(String(localized: .routeWait(wait))) }
        return words.joined(separator: ", ")
    }
}
