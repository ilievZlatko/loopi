import LoopiCore
import SwiftUI

/// The ride bar for a whole journey: walks are dots, rides are filled with coral
/// when they are live, and a dashed outline by the timetable.
///
/// VoiceOver skips it. The words beside it say how the journey goes.
public struct JourneyBar: View {
    private let journey: Journey
    private let scale: ClosedRange<Date>?
    private let isLarge: Bool

    @ScaledMetric(relativeTo: .body) private var textScale: CGFloat = 1

    /// - Parameter scale: The time from one edge to the other, for several bars
    ///   under each other. Without it the journey takes the whole width.
    public init(_ journey: Journey, on scale: ClosedRange<Date>? = nil, isLarge: Bool = false) {
        self.journey = journey
        self.scale = scale
        self.isLarge = isLarge
    }

    public var body: some View {
        let grown = min(textScale, 1.6)
        let height = (isLarge ? 42 : 32) * grown
        let inset = 4 * grown
        Color.clear
            .frame(height: height)
            .overlay {
                GeometryReader { geometry in
                    let place = place(in: geometry.size.width, inset: inset, height: height)
                    HStack(spacing: 0) {
                        content(width: place.width - 2 * inset, height: height - 2 * inset)
                    }
                    .padding(inset)
                    .background {
                        Capsule().fill(.mapLand).strokeBorder(.surfaceEdge, lineWidth: 1.25)
                    }
                    .offset(x: place.offset)
                }
            }
            .accessibilityHidden(true)
    }

    @ViewBuilder private func content(width: CGFloat, height: CGFloat) -> some View {
        let parts = journey.parts
        let widths = JourneyBarLayout.widths(of: parts.map { layout(of: $0, height) }, in: width)
        ForEach(parts.indices, id: \.self) { index in
            Group {
                switch parts[index].kind {
                case .walk: WalkDots(axis: .horizontal)
                case .wait: Color.clear
                case .ride(let ride): pill(ride)
                }
            }
            .frame(width: max(0, widths[index]), height: height)
        }
    }

    private func pill(_ ride: JourneyRide) -> some View {
        RideBarTravelled(isLive: ride.certainty != .scheduled)
            .overlay {
                Text(verbatim: ride.line)
                    .textStyle(isLarge ? .rowBold : .captionBold)
                    .foregroundStyle(ride.certainty == .scheduled ? .textInk : .rideOn)
                    .lineLimit(1)
                    .minimumScaleFactor(0.6)
                    .padding(.horizontal, Space.xs)
            }
    }

    private func place(in width: CGFloat, inset: CGFloat, height: CGFloat)
        -> (offset: CGFloat, width: CGFloat)
    {
        guard let scale else { return (0, width) }
        let whole = scale.upperBound.timeIntervalSince(scale.lowerBound)
        guard whole > 0 else { return (0, width) }
        let narrowest = journey.parts.reduce(2 * inset) { $0 + layout(of: $1, height).narrowest }
        return JourneyBarLayout.place(
            from: journey.start.timeIntervalSince(scale.lowerBound) / whole,
            to: journey.end.timeIntervalSince(scale.lowerBound) / whole,
            narrowest: narrowest, in: width)
    }

    private func layout(of part: JourneyPart, _ height: CGFloat) -> JourneyBarLayout.Part {
        let narrowest =
            switch part.kind {
            case .walk: 14 * textScale
            case .wait: 4.0
            case .ride(let ride): height * 0.7 + CGFloat(ride.line.count) * 9 * textScale
            }
        return .init(share: part.seconds, narrowest: narrowest)
    }
}
