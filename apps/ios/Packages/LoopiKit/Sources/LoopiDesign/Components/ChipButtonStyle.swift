import SwiftUI

/// A choice in a row of choices. The chosen one is dark with light words, so it
/// stands out without colour. Put them in a `ChipRow`.
public struct ChipButtonStyle: ButtonStyle {
    let isSelected: Bool
    /// Whether long words may take more lines. In a `ChipRow` they needn't: it scrolls.
    let wraps: Bool

    public func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .textStyle(.smallBold)
            .lineLimit(wraps ? nil : 1)
            .multilineTextAlignment(.leading)
            .fixedSize(horizontal: !wraps, vertical: true)
            .foregroundStyle(isSelected ? .actionGot : .textInk)
            .padding(.horizontal, Space.l)
            .padding(.vertical, Space.s)
            .frame(minHeight: Size.tap)
            .background(isSelected ? .actionGo : .mapLand, in: .capsule)
            .contentShape(.capsule)
            .accessibilityAddTraits(isSelected ? .isSelected : [])
            .pressFeedback(configuration.isPressed)
    }
}

extension ButtonStyle where Self == ChipButtonStyle {
    public static func chip(isSelected: Bool, wraps: Bool = false) -> ChipButtonStyle {
        ChipButtonStyle(isSelected: isSelected, wraps: wraps)
    }
}
