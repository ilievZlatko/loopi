import LoopiDesign
import SwiftUI

/// The bus with a few big words under it, in the middle, and what to do at the
/// foot. On a short screen the bus is smaller, so that the words have room.
struct BusPage<Actions: View>: View {
    let diameter: CGFloat
    let title: Text
    let text: Text
    @ViewBuilder let actions: Actions

    var body: some View {
        ViewThatFits(in: .vertical) {
            page(under: diameter)
            page(under: diameter * 0.6)
            // With large text everything scrolls, the buttons too.
            ScrollView { page(under: diameter * 0.6) }
                .scrollBounceBehavior(.basedOnSize)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background { AuraBackground() }
    }

    private func page(under diameter: CGFloat) -> some View {
        VStack(spacing: 0) {
            words(under: diameter)
                .frame(maxHeight: .infinity)
            VStack(spacing: Space.m) { actions }
                .fixedSize(horizontal: false, vertical: true)
                .padding(.horizontal, Space.l)
                .padding(.vertical, Space.s)
        }
    }

    private func words(under diameter: CGFloat) -> some View {
        VStack(spacing: Space.xl) {
            BusOrb(diameter: diameter)
            VStack(spacing: Space.m) {
                title
                    .textStyle(.titleLarge)
                    .accessibilityAddTraits(.isHeader)
                text.textStyle(.rowMedium)
            }
            .fixedSize(horizontal: false, vertical: true)
            .multilineTextAlignment(.center)
        }
        .padding(.horizontal, Space.xl)
        .padding(.vertical, Space.l)
        .frame(maxWidth: .infinity)
    }
}
