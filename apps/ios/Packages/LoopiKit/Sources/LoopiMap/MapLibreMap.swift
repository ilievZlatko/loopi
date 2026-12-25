#if os(iOS)
    import LoopiCore
    @preconcurrency import MapLibre
    import SwiftUI

    /// MapLibre's own view, which is UIKit's.
    struct MapLibreMap: UIViewRepresentable {
        /// Close enough to read the streets around the centre.
        private static let streets = 14.5

        let center: Coordinate
        let style: MapStyle
        @Binding var status: MapStatus

        func makeCoordinator() -> Coordinator {
            Coordinator(status: $status, center: center, style: style)
        }

        func makeUIView(context: Context) -> MLNMapView {
            let map = MLNMapView(frame: .zero, styleJSON: style.json())
            map.delegate = context.coordinator
            map.minimumZoomLevel = 8
            // North stays up and the map flat, so there's no compass to need.
            map.allowsRotating = false
            map.allowsTilting = false
            map.compassView.isHidden = true
            map.logoView.isHidden = true
            // The screen names the sources, in Loopi's look.
            map.attributionButton.isHidden = true
            map.setCenter(center.forMapLibre, zoomLevel: Self.streets, animated: false)
            context.coordinator.expectMap()
            return map
        }

        static func dismantleUIView(_ map: MLNMapView, coordinator: Coordinator) {
            coordinator.stopExpecting()
        }

        func updateUIView(_ map: MLNMapView, context: Context) {
            let shown = context.coordinator
            shown.status = $status
            let tryAgain = status == .loading && !shown.isExpectingMap
            if shown.style != style || tryAgain {
                shown.style = style
                if tryAgain { shown.attempt += 1 }
                map.styleJSON = style.json(attempt: shown.attempt)
                shown.expectMap()
            }
            if shown.center != center {
                shown.center = center
                // Another city: too far to glide there.
                map.setCenter(center.forMapLibre, zoomLevel: Self.streets, animated: false)
            }
        }

        @MainActor final class Coordinator: NSObject {
            /// MapLibre doesn't say when it has no connection, only when all is there.
            private static let patience = Duration.seconds(8)

            var status: Binding<MapStatus>
            var center: Coordinate
            var style: MapStyle
            var attempt = 1
            private var waiting: Task<Void, Never>?
            var isExpectingMap: Bool { waiting != nil }

            init(status: Binding<MapStatus>, center: Coordinate, style: MapStyle) {
                self.status = status
                self.center = center
                self.style = style
            }

            /// Something new has to load. If it takes too long, the status says so.
            func expectMap() {
                guard waiting == nil else { return }
                waiting = Task { [weak self] in
                    try? await Task.sleep(for: Self.patience)
                    guard !Task.isCancelled else { return }
                    self?.waiting = nil
                    self?.status.wrappedValue = .incomplete
                }
            }

            func stopExpecting() {
                waiting?.cancel()
                waiting = nil
            }
        }
    }

    extension MapLibreMap.Coordinator: @preconcurrency MLNMapViewDelegate {
        func mapView(_ mapView: MLNMapView, regionDidChangeAnimated animated: Bool) {
            expectMap()
        }

        func mapViewDidBecomeIdle(_ mapView: MLNMapView) {
            stopExpecting()
            if status.wrappedValue != .shown { status.wrappedValue = .shown }
        }

        func mapViewDidFailLoadingMap(_ mapView: MLNMapView, withError error: any Error) {
            stopExpecting()
            status.wrappedValue = .incomplete
        }
    }

    extension Coordinate {
        fileprivate var forMapLibre: CLLocationCoordinate2D {
            CLLocationCoordinate2D(latitude: latitude, longitude: longitude)
        }
    }
#endif
