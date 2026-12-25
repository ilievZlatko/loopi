import SwiftUI

struct AuraTextModifier: ViewModifier {
    private let style: AuraText
    @ScaledMetric private var size: CGFloat
    @Environment(\.legibilityWeight) private var legibilityWeight

    init(style: AuraText) {
        self.style = style
        _size = ScaledMetric(wrappedValue: style.size, relativeTo: style.growsLike)
    }

    func body(content: Content) -> some View {
        let weight = style.weight(bolder: legibilityWeight == .bold)
        let text =
            content
            .font(style.font.font(weight: weight, size: size))
            .tracking(size * style.letterSpacing)
        // The fonts' own line height is 1.37. Before iOS 26 it can't be lowered.
        if #available(iOS 26, macOS 26, watchOS 26, *), let lineHeight = style.lineHeight {
            text.lineHeight(.exact(points: size * lineHeight))
        } else {
            text
        }
    }
}
