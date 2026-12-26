import SwiftUI

/// A round glass button with only an icon. Give it a title all the same, for
/// VoiceOver: `Button(action: …) { Label { Text(…) } icon: { IconView(.bell, size: 22) } }`.
public struct RoundButtonStyle: ButtonStyle {
    let glass: AuraGlass

    public func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .labelStyle(.namedIcon)
            .foregroundStyle(.textInk)
            .padding(Space.m)
            .frame(minWidth: Size.round, minHeight: Size.round)
            .glass(glass, in: .circle)
            .contentShape(.circle)
            .pressFeedback(configuration.isPressed)
    }
}

extension ButtonStyle where Self == RoundButtonStyle {
    public static var round: RoundButtonStyle { RoundButtonStyle(glass: .clear) }
    public static func round(on glass: AuraGlass) -> RoundButtonStyle {
        RoundButtonStyle(glass: glass)
    }
}
