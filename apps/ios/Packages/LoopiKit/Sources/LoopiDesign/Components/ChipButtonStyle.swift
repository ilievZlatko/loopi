import SwiftUI

/// A choice in a row of choices. The chosen one is dark with light words, so it
/// stands out without colour. Put them in a `ChipRow`.
public struct ChipButtonStyle: ButtonStyle {
    let isSelected: Bool

    public func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .textStyle(.smallBold)
            .lineLimit(1)
            .fixedSize()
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
    public static func chip(isSelected: Bool) -> ChipButtonStyle {
        ChipButtonStyle(isSelected: isSelected)
    }
}
