#if os(iOS)
    import LoopiCore
    @preconcurrency import MapLibre
    import UIKit

    /// MapLibre's view, with what VoiceOver finds on it: the markers near the
    /// middle, each where it stands. MapLibre knows only its own.
    final class MarkerMapView: MLNMapView {
        /// More of a kind would be a long way to swipe through.
        private static let mostRead = 20

        var markers = MapMarkers() { didSet { elements = nil } }
        var speech: MapSpeech?
        /// The part that nothing covers.
        var openPart: CGRect = .zero { didSet { if openPart != oldValue { elements = nil } } }
        var choose: (MapMarker) -> Void = { _ in }

        /// The first size counts too.
        var resized: () -> Void = {}

        private var elements: [MarkerElement]?
        private var size = CGSize.zero

        override func layoutSubviews() {
            super.layoutSubviews()
            guard bounds.size != size else { return }
            size = bounds.size
            elements = nil
            resized()
        }

        func forgetElements() { elements = nil }

        private func currentElements() -> [MarkerElement] {
            if let elements { return elements }
            let made = makeElements()
            elements = made
            return made
        }

        private func makeElements() -> [MarkerElement] {
            guard let speech else { return [] }
            var made: [MarkerElement] = []
            if let rider = markers.rider, openPart.contains(point(of: rider)) {
                made.append(
                    MarkerElement(on: self, at: point(of: rider), words: speech.rider, tap: nil))
            }
            guard zoomLevel >= MarkerLayers.closest || markers.route != nil else { return made }
            made += nearest(markers.vehicles, at: \.location).map { vehicle, point in
                MarkerElement(on: self, at: point, words: speech.vehicle(vehicle)) { [weak self] in
                    self?.choose(.vehicle(vehicle.id))
                }
            }
            let stops = markers.stops + (markers.route?.stops ?? [])
            made += nearest(stops, at: \.location).map { stop, point in
                MarkerElement(on: self, at: point, words: speech.stop(stop)) { [weak self] in
                    self?.choose(.stop(stop.id))
                }
            }
            return made
        }

        private func nearest<Item>(_ items: [Item], at place: (Item) -> Coordinate)
            -> [(Item, CGPoint)]
        {
            let middle = CGPoint(x: openPart.midX, y: openPart.midY)
            func distance(_ point: CGPoint) -> CGFloat {
                hypot(point.x - middle.x, point.y - middle.y)
            }
            return items.map { ($0, point(of: place($0))) }
                .filter { openPart.contains($0.1) }
                .sorted { distance($0.1) < distance($1.1) }
                .prefix(Self.mostRead).map { $0 }
        }

        func point(of place: Coordinate) -> CGPoint {
            convert(place.forMapLibre, toPointTo: self)
        }

        override func accessibilityElementCount() -> Int { currentElements().count }

        override func accessibilityElement(at index: Int) -> Any? {
            let elements = currentElements()
            return elements.indices.contains(index) ? elements[index] : nil
        }

        override func index(ofAccessibilityElement element: Any) -> Int {
            currentElements().firstIndex { $0 === element as AnyObject } ?? NSNotFound
        }
    }

    /// One marker, as VoiceOver finds it.
    private final class MarkerElement: UIAccessibilityElement {
        private let tap: (() -> Void)?

        init(on map: UIView, at point: CGPoint, words: String, tap: (() -> Void)?) {
            self.tap = tap
            super.init(accessibilityContainer: map)
            accessibilityLabel = words
            accessibilityTraits = tap == nil ? .staticText : .button
            accessibilityFrameInContainerSpace = CGRect(
                x: point.x - 22, y: point.y - 22, width: 44, height: 44)
        }

        override func accessibilityActivate() -> Bool {
            tap?()
            return tap != nil
        }
    }
#endif
