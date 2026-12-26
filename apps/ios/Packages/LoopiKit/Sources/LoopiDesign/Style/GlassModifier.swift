import SwiftUI

struct GlassModifier<S: InsettableShape>: ViewModifier {
    let glass: AuraGlass
    let shape: S

    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency

    func body(content: Content) -> some View {
        content.background {
            // What moves on the map shows through softly, or it would disturb the words.
            if glass == .sheet, !reduceTransparency { shape.fill(.ultraThinMaterial) }
            shape
                .fill(reduceTransparency ? .surfaceBase : glass.fill)
                .strokeBorder(.surfaceEdge, lineWidth: 1)
                .auraShadow(.glass)
        }
    }
}
