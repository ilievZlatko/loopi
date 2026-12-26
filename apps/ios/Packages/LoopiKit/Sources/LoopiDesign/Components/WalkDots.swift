import SwiftUI

/// A walk in a bar or beside its words: as many dots as fit, in the middle.
public struct WalkDots: View {
    private let axis: Axis

    public init(axis: Axis) {
        self.axis = axis
    }

    public var body: some View {
        Canvas { context, size in
            let isAcross = axis == .horizontal
            let length = isAcross ? size.width : size.height
            let dot: CGFloat = isAcross ? 4 : 5
            let step: CGFloat = isAcross ? 7.5 : 14
            // Room at both ends, but never without a single one.
            let count = max(1, Int((length - dot) / step))
            let first = (length - CGFloat(count - 1) * step) / 2
            for index in 0..<count {
                let along = first + CGFloat(index) * step
                let circle = CGRect(
                    x: (isAcross ? along : size.width / 2) - dot / 2,
                    y: (isAcross ? size.height / 2 : along) - dot / 2, width: dot, height: dot)
                context.fill(Path(ellipseIn: circle), with: .style(.textInk))
            }
        }
        .accessibilityHidden(true)
    }
}
