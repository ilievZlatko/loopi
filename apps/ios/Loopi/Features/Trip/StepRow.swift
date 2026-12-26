import LoopiDesign
import SwiftUI

/// A step of a journey: its time, its part of the bar, and what to do.
struct StepRow<Rail: View, Words: View>: View {
    /// How wide the times are.
    let clock: CGFloat
    /// At the top.
    var start: String?
    /// At the bottom.
    var end: String?
    @ViewBuilder let rail: Rail
    @ViewBuilder let words: Words

    /// The time stands level with the middle of a vehicle or a dot.
    static var inset: CGFloat { JourneyRail.end - 11 }

    var body: some View {
        words
            .padding(.vertical, Self.inset)
            .frame(maxWidth: .infinity, alignment: .topLeading)
            .padding(.leading, clock + Space.m + JourneyRail.width + Space.l)
            .overlay(alignment: .topLeading) {
                VStack(alignment: .trailing, spacing: 0) {
                    time(start)
                    Spacer(minLength: 0)
                    time(end)
                }
                .padding(.vertical, Self.inset)
                .frame(width: clock)
            }
            .overlay(alignment: .leading) {
                rail
                    .frame(width: JourneyRail.width)
                    .padding(.leading, clock + Space.m)
            }
    }

    @ViewBuilder private func time(_ time: String?) -> some View {
        if let time {
            Text(verbatim: time)
                .textStyle(.bodyBold)
                .monospacedDigit()
                .lineLimit(1)
                .fixedSize()
                .frame(width: clock, alignment: .trailing)
        }
    }
}
