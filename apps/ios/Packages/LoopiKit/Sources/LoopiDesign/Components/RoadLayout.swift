import SwiftUI

/// The time line of Now: a road from the rider's stop, at the bottom, into the
/// next minutes. Every part says with `roadPart` what it is; those that leave
/// stand beside the road, the soonest lowest. It takes the height it is given,
/// and more only when its parts need it.
public struct RoadLayout: Layout {
    public enum Part: Equatable, Sendable {
        case road
        /// A dot on the road.
        case dot(minutes: Double)
        /// The words left of a dot.
        case label(minutes: Double)
        case departure(minutes: Double)
    }

    /// How much time the road covers.
    private let minutes: Double

    private static let roadWidth: CGFloat = 14
    /// Between the ends of the road and its first and last minute.
    private static let nearEnd: CGFloat = 8
    private static let farEnd: CGFloat = 22
    /// How far right of the road the first, second… departure stands, when there is room.
    private static let indents: [CGFloat] = [0, 128, 1, 85]

    public init(minutes: Double) {
        self.minutes = minutes
    }

    public func sizeThatFits(
        proposal: ProposedViewSize, subviews: Subviews, cache: inout ()
    ) -> CGSize {
        let width = proposal.replacingUnspecifiedDimensions().width
        let plan = Plan(subviews: subviews, width: width)
        return CGSize(width: width, height: max(proposal.height ?? 0, plan.spacing.shortest))
    }

    public func placeSubviews(
        in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()
    ) {
        let plan = Plan(subviews: subviews, width: bounds.width)
        let roadCenter = bounds.minX + plan.labelWidth + Space.s + Self.roadWidth / 2

        func distance(of minutes: Double) -> CGFloat {
            Self.nearEnd
                + (bounds.height - Self.nearEnd - Self.farEnd) * minutes / self.minutes
        }

        for subview in subviews {
            switch subview[RoadPartKey.self] {
            case .road:
                subview.place(
                    at: CGPoint(x: roadCenter, y: bounds.midY), anchor: .center,
                    proposal: .init(width: Self.roadWidth, height: bounds.height))
            case .dot(let minutes):
                subview.place(
                    at: CGPoint(x: roadCenter, y: bounds.maxY - distance(of: minutes)),
                    anchor: .center, proposal: .unspecified)
            case .label(let minutes):
                subview.place(
                    at: CGPoint(
                        x: bounds.minX + plan.labelWidth, y: bounds.maxY - distance(of: minutes)),
                    anchor: .trailing, proposal: .unspecified)
            case .departure, nil:
                break
            }
        }

        let centers = plan.spacing.centers(
            wanted: plan.departures.map { distance(of: $0.minutes) }, length: bounds.height)
        for (departure, center) in zip(plan.departures, centers) {
            departure.subview.place(
                at: CGPoint(x: bounds.minX + departure.x, y: bounds.maxY - center),
                anchor: .leading,
                proposal: .init(width: departure.size.width, height: departure.size.height))
        }
    }

    /// What stands where across the road. How far along it, only the height can tell.
    private struct Plan {
        struct Departure {
            let subview: LayoutSubview
            let minutes: Double
            let x: CGFloat
            let size: CGSize
        }

        let labelWidth: CGFloat
        let departures: [Departure]

        var spacing: RoadSpacing { RoadSpacing(heights: departures.map(\.size.height)) }

        init(subviews: Subviews, width: CGFloat) {
            let labels = subviews.filter {
                if case .label = $0[RoadPartKey.self] { true } else { false }
            }
            let labelWidth = labels.map { $0.sizeThatFits(.unspecified).width }.max() ?? 0
            let start = labelWidth + Space.s + RoadLayout.roadWidth + 6
            let room = max(0, width - start)

            var departures: [Departure] = []
            for subview in subviews {
                guard case .departure(let minutes) = subview[RoadPartKey.self] else { continue }
                let wanted = RoadLayout.indents[departures.count % RoadLayout.indents.count]
                let ideal = subview.sizeThatFits(.unspecified).width.rounded(.up)
                // Long words take the room of the indent before they break.
                let indent = min(wanted, max(0, room - ideal))
                let size = subview.sizeThatFits(.init(width: room - indent, height: nil))
                departures.append(
                    Departure(
                        subview: subview, minutes: minutes, x: start + indent,
                        size: CGSize(width: room - indent, height: size.height)))
            }
            self.labelWidth = labelWidth
            self.departures = departures
        }
    }
}

private struct RoadPartKey: LayoutValueKey {
    static let defaultValue: RoadLayout.Part? = nil
}

extension View {
    /// What this view is in a `RoadLayout`. Give departures in the order they leave.
    public func roadPart(_ part: RoadLayout.Part) -> some View {
        layoutValue(key: RoadPartKey.self, value: part)
    }
}
