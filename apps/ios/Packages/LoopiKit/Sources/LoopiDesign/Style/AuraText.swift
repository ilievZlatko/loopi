import SwiftUI

/// A text style of the design system: `Text(…).textStyle(.rowBold)`.
public struct AuraText: Sendable {
    let font: AuraFont
    let weight: Int
    let size: CGFloat
    /// A share of the size; the font's own when nil.
    let lineHeight: CGFloat?
    /// A share of the size.
    let letterSpacing: CGFloat
    /// The system style whose growth it follows when the rider wants larger text.
    let growsLike: Font.TextStyle

    /// With Bold Text switched on, one weight heavier.
    func weight(bolder: Bool) -> Int {
        bolder ? min(weight + 100, font == .manrope ? 800 : 900) : weight
    }
}

extension View {
    public func textStyle(_ style: AuraText) -> some View {
        modifier(AuraTextModifier(style: style))
    }
}
