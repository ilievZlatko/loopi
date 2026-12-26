import SwiftUI

struct AuraShadow {
    let y: CGFloat
    /// As in Figma. SwiftUI's radius is half of it.
    let blur: CGFloat
    let color: AuraColor
}

extension View {
    func auraShadow(_ shadow: AuraShadow) -> some View {
        modifier(ShadowModifier(shadow: shadow))
    }
}

private struct ShadowModifier: ViewModifier {
    let shadow: AuraShadow

    @Environment(\.colorScheme) private var scheme

    func body(content: Content) -> some View {
        content.shadow(
            color: shadow.color.color(in: scheme), radius: shadow.blur / 2, y: shadow.y)
    }
}
