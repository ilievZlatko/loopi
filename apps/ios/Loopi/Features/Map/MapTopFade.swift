import LoopiDesign
import SwiftUI

/// Keeps the clock and the battery readable over the map's names and roads.
struct MapTopFade: View {
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        let land = AuraColor.mapLand.color(in: scheme)
        GeometryReader { screen in
            LinearGradient(
                colors: [land, land.opacity(0.8), land.opacity(0)], startPoint: .top,
                endPoint: .bottom
            )
            .frame(height: screen.safeAreaInsets.top)
            .ignoresSafeArea()
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}
