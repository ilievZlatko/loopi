import SwiftUI

/// What a glass surface is made of. It depends on what lies behind it.
public enum AuraGlass: Sendable {
    /// Buttons and fields on a screen with glows. Only for words in `.textInk`:
    /// at night `.textSub` is too weak on it.
    case clear
    /// A card with text on a screen with glows: darker at night, so small text stays readable.
    case card
    /// Anything on a map.
    case sheet

    var fill: AuraColor {
        switch self {
        case .clear: .surfaceGlass
        case .card: .surfaceCard
        case .sheet: .surfaceSheet
        }
    }
}

extension View {
    /// Puts the view on a glass surface with a light edge and a soft shadow.
    public func glass(_ glass: AuraGlass, in shape: some InsettableShape) -> some View {
        modifier(GlassModifier(glass: glass, shape: shape))
    }

    /// A glass card, the size of its content.
    public func glassCard(_ glass: AuraGlass = .card) -> some View {
        self.glass(glass, in: .rect(cornerRadius: Radius.card))
    }
}
