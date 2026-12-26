import LoopiCore
import LoopiDesign
import SwiftUI

/// The whole journey on a map.
struct JourneyMapView: View {
    let page: JourneyMapPage

    @State private var size = CGSize.zero

    var body: some View {
        JourneyMap(
            journey: page.journey, trip: page.trip, city: page.city, ends: [], size: size
        )
        .onGeometryChange(for: CGSize.self, of: \.size) { size = $0 }
        .navigationTitle(Text(.routesTitle(page.trip.to.title)))
        .toolbar(removing: .title)
        .toolbarTitleDisplayMode(.inline)
        .toolbarVisibility(.hidden, for: .tabBar)
        .followingRider()
    }
}
