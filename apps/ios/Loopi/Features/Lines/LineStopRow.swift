import LoopiCore
import LoopiDesign
import SwiftUI

/// A stop of a line with two of its times.
struct LineStopRow: View {
    let stop: LineStop
    let times: [LineStop.Time]
    /// Whether the times are the next ones, and not the first and last of a day.
    /// Those need their AM and PM.
    let areNext: Bool
    /// For the rider's own stop, how long they walk there.
    let walk: Int?
    /// Whether a vehicle is on its way here.
    let isNextStop: Bool
    let timeZone: String

    @Environment(\.dynamicTypeSize) private var textSize
    @ScaledMetric(relativeTo: .body) private var column: CGFloat = 60

    var body: some View {
        let layout =
            textSize.isAccessibilitySize
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: Space.xs))
            : AnyLayout(HStackLayout(spacing: Space.s))
        layout {
            name
                .frame(maxWidth: .infinity, alignment: .leading)
            HStack(spacing: Space.xs) {
                ForEach(0..<2, id: \.self) { index in
                    if times.indices.contains(index) { time(times[index]) } else { gap }
                }
            }
        }
        .padding(.vertical, Space.s)
        .frame(minHeight: 60)
        .accessibilityElement(children: .combine)
        .accessibilityValue(isNextStop ? Text(.lineComing) : Text(verbatim: ""))
    }

    private var name: some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(stop.stop.name)
                .textStyle(walk == nil ? .bodySemiBold : .bodyBold)
                .multilineTextAlignment(.leading)
            if let walk {
                HStack(spacing: Space.xs) {
                    IconView(.personSimpleWalkFill, size: 15, growsLike: .footnote)
                    Text(.lineYours(walk)).textStyle(.captionSemiBold)
                }
                .foregroundStyle(.textSub)
            }
        }
    }

    private func time(_ time: LineStop.Time) -> some View {
        HStack(spacing: 2) {
            if time.certainty == .live {
                IconView(.broadcastFill, size: 12, growsLike: .footnote)
                    .accessibilityHidden(false)
                    .accessibilityLabel(Text(.statusLive))
            }
            Text(time.time.clockTime(in: timeZone, isShort: areNext))
                .textStyle(time.certainty == .live ? .bodyBold : .bodySemiBold)
                .monospacedDigit()
        }
        .lineLimit(1)
        .fixedSize()
        .frame(
            minWidth: column, alignment: textSize.isAccessibilitySize ? .leading : .trailing)
    }

    private var gap: some View {
        Color.clear.frame(width: column, height: 1).accessibilityHidden(true)
    }
}
