import SwiftUI

/// Chips beside each other. With long words or large text the row scrolls
/// sideways to the edges of the screen, `margin` away from its content.
public struct ChipRow<Chips: View>: View {
    private let margin: CGFloat
    private let chips: Chips

    public init(margin: CGFloat = Space.l, @ViewBuilder chips: () -> Chips) {
        self.margin = margin
        self.chips = chips()
    }

    public var body: some View {
        ScrollView(.horizontal) {
            HStack(spacing: Space.s) { chips }
        }
        .scrollIndicators(.hidden)
        .scrollBounceBehavior(.basedOnSize, axes: .horizontal)
        .contentMargins(.horizontal, margin, for: .scrollContent)
        // A scroll view goes on under the safe area. On iPhone Duo that's where the
        // toolbar stands, and a chip under the profile circle can't be read.
        .contentShape(.rect)
        .clipped()
        .padding(.horizontal, -margin)
    }
}
