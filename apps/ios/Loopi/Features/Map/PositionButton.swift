import LoopiCore
import LoopiDesign
import SwiftUI

/// Brings the map to where the rider is. The first time iOS asks for the
/// location.
struct PositionButton: View {
    let go: (Coordinate) -> Void

    @Environment(RiderLocation.self) private var location
    @Environment(\.openURL) private var openURL
    @State private var isDenied = false
    @State private var isUnknown = false

    var body: some View {
        Button(action: tap) {
            Label {
                Text(.mapPosition)
            } icon: {
                IconView(.crosshair, size: 22)
            }
        }
        .buttonStyle(.round(on: .sheet))
        .alert(Text(.mapPositionDenied), isPresented: $isDenied) {
            Button(.nowPlaceDeniedAction) {
                if let settings = URL(string: UIApplication.openSettingsURLString) {
                    openURL(settings)
                }
            }
            Button(.actionClose, role: .cancel) {}
        }
        .alert(Text(.mapPositionUnknown), isPresented: $isUnknown) {
            Button(.actionClose, role: .cancel) {}
        }
    }

    private func tap() {
        if let position = location.exactPosition { return go(position) }
        switch location.access {
        case .notAsked: Task { await location.ask() }
        case .denied: isDenied = true
        case .allowed: isUnknown = true
        }
    }
}
