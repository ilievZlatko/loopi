#if os(iOS)
    import LoopiCore
    @preconcurrency import MapLibre
    import SwiftUI

    /// MapLibre's own view, which is UIKit's.
    struct MapLibreMap: UIViewRepresentable {
        let focus: MapFocus
        let markers: MapMarkers
        let speech: MapSpeech
        let style: MapStyle
        let look: MarkerLook
        /// What the bars and panels around the map cover.
        let covered: EdgeInsets
        let actions: MapActions
        @Binding var status: MapStatus

        func makeCoordinator() -> MapCoordinator {
            MapCoordinator(map: self)
        }

        func makeUIView(context: Context) -> MarkerMapView {
            let map = MarkerMapView(frame: .zero, styleJSON: style.json())
            map.minimumZoomLevel = 8
            // North stays up and the map flat, so there's no compass to need.
            map.allowsRotating = false
            map.allowsTilting = false
            map.compassView.isHidden = true
            map.logoView.isHidden = true
            // The screen names the sources, in Loopi's look.
            map.attributionButton.isHidden = true
            map.automaticallyAdjustsContentInset = false
            context.coordinator.start(on: map)
            return map
        }

        static func dismantleUIView(_ map: MarkerMapView, coordinator: MapCoordinator) {
            coordinator.stopExpecting()
        }

        func updateUIView(_ map: MarkerMapView, context: Context) {
            context.coordinator.update(map, to: self)
        }
    }
#endif
