import SwiftUI

struct GlassModifier<S: InsettableShape>: ViewModifier {
    let glass: AuraGlass
    let shape: S

    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency

    func body(content: Content) -> some View {
        let shadow = AuraShadow.glass
        content.background {
            shape
                .fill(reduceTransparency ? .surfaceBase : glass.fill)
                .strokeBorder(.surfaceEdge, lineWidth: 1)
                .shadow(color: shadow.color.color(in: scheme), radius: shadow.blur / 2, y: shadow.y)
        }
    }
}
