import SwiftUI

extension EnvironmentValues {
    /// The most a card on the map may take of its height.
    @Entry var mapCardHeight = CGFloat.infinity
}

/// As high as its content, but scrolls instead of growing over a limit.
struct NoHigher<Content: View>: View {
    let limit: CGFloat
    @ViewBuilder let content: Content

    var body: some View {
        Limited(limit: limit) {
            ViewThatFits(in: .vertical) {
                content
                ScrollView { content }
            }
        }
    }

    private struct Limited: Layout {
        let limit: CGFloat

        func sizeThatFits(
            proposal: ProposedViewSize, subviews: Subviews, cache: inout ()
        ) -> CGSize {
            guard let content = subviews.first else { return .zero }
            let ideal = content.sizeThatFits(.init(width: proposal.width, height: nil))
            return CGSize(width: ideal.width, height: min(ideal.height, limit))
        }

        func placeSubviews(
            in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()
        ) {
            subviews.first?.place(at: bounds.origin, proposal: .init(bounds.size))
        }
    }
}
