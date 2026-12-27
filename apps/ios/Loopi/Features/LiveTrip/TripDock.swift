import LoopiDesign
import SwiftUI

extension View {
    /// The running trip's card, above the menu. A tap brings its screen back.
    func withTripDock() -> some View {
        modifier(TripDock())
    }
}

private struct TripDock: ViewModifier {
    @Environment(TripModel.self) private var trips

    func body(content: Content) -> some View {
        content.safeAreaInset(edge: .bottom, spacing: 0) {
            if let glance = trips.glance {
                Button {
                    trips.isOpen = true
                } label: {
                    LiveTripCard(trip: glance, isDocked: true)
                        // Pages scroll under it.
                        .glassCard(.sheet)
                        .contentShape(.rect(cornerRadius: Radius.card))
                }
                .buttonStyle(.row)
                .accessibilityHint(Text(.tripOpen))
                .frame(maxWidth: 560)
                .padding(.horizontal, Space.l)
                .padding(.bottom, Space.s)
            }
        }
    }
}
