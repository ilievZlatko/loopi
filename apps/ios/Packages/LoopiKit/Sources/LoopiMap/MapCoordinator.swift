#if os(iOS)
    import LoopiCore
    @preconcurrency import MapLibre
    import SwiftUI

    /// Keeps MapLibre's view and the screen in step.
    @MainActor final class MapCoordinator: NSObject {
        /// Close enough to read the streets around the middle.
        private static let streets = 14.5
        /// MapLibre doesn't say when it has no connection, only when all is there.
        private static let patience = Duration.seconds(8)
        /// How close to the edges a chosen marker may stand, in points. At the
        /// bottom are the credit and the button.
        private static let margin = UIEdgeInsets(top: 40, left: 40, bottom: 100, right: 40)

        /// The same for a route: the names under its stops need more room.
        private static let routeMargin = UIEdgeInsets(top: 50, left: 80, bottom: 120, right: 80)

        private var shown: MapLibreMap
        private var layers: MarkerLayers?
        private var attempt = 1
        private var waiting: Task<Void, Never>?
        /// Whether the rider has moved the map since they chose a marker.
        private var hasLookedAway = false
        private var revealing: Task<Void, Never>?
        private var showing: Task<Void, Never>?
        private var glide = VehicleGlide()
        private var driving: CADisplayLink?

        init(map: MapLibreMap) {
            shown = map
        }

        func start(on map: MarkerMapView) {
            map.delegate = self
            map.resized = { [weak self, weak map] in
                guard let self, let map else { return }
                placeLabel(on: map)
                revealChosen(on: map)
                tellSight(of: map, isRidersChoice: false)
            }
            if let first = shown.focus.places.first {
                map.setCenter(first.forMapLibre, zoomLevel: Self.streets, animated: false)
            }
            if shown.focus.places.count > 1 { go(to: shown.focus, on: map) }
            glide.drive(to: shown.markers.vehicles, at: CACurrentMediaTime())
            let tap = UITapGestureRecognizer(target: self, action: #selector(tap(_:)))
            for own in map.gestureRecognizers ?? [] where own is UITapGestureRecognizer {
                tap.require(toFail: own)
            }
            map.addGestureRecognizer(tap)
            // The first style is there before the map has a delegate to tell.
            if let style = map.style { addMarkers(to: style) }
            expectMap()
        }

        private func addMarkers(to style: MLNStyle) {
            guard layers == nil else { return }
            layers = MarkerLayers(in: style, look: shown.look)
            layers?.show(shown.markers)
            layers?.put(glide.places(at: CACurrentMediaTime()))
        }

        func update(_ map: MarkerMapView, to latest: MapLibreMap) {
            let before = shown
            shown = latest
            let tryAgain = latest.status == .loading && waiting == nil
            if before.style != latest.style || tryAgain {
                if tryAgain { attempt += 1 }
                layers = nil
                map.styleJSON = latest.style.json(attempt: attempt)
                expectMap()
            }
            layers?.show(latest.markers)
            if before.markers.vehicles != latest.markers.vehicles { drive() }
            if before.markers.chosen != latest.markers.chosen { placeLabel(on: map) }

            map.speech = latest.speech
            map.openPart = openPart(of: map)
            if before.markers != latest.markers { map.markers = latest.markers }
            map.choose = { latest.actions.choose($0) }

            if before.focus != latest.focus {
                go(to: latest.focus, on: map)
            } else {
                if before.markers.chosen != latest.markers.chosen { hasLookedAway = false }
                if before.markers.chosen != latest.markers.chosen
                    || before.covered != latest.covered
                    // It has driven on.
                    || before.markers.chosenPlace != latest.markers.chosenPlace
                {
                    revealChosen(on: map)
                }
            }
        }

        private func go(to focus: MapFocus, on map: MarkerMapView) {
            showing?.cancel()
            showing = nil
            guard focus.places.count == 1 else { return show(focus, on: map) }
            hasLookedAway = true
            let isGliding = focus.isGliding && !UIAccessibility.isReduceMotionEnabled
            map.setCenter(
                focus.places[0].forMapLibre, zoomLevel: max(map.zoomLevel, Self.streets),
                animated: isGliding)
        }

        /// Brings several places on the part of the map that nothing covers. Waits
        /// for the panel that comes with them, and for the map's first size.
        private func show(_ focus: MapFocus, on map: MarkerMapView) {
            guard let area = CoordinateBounds(around: focus.places) else { return }
            hasLookedAway = false
            revealing?.cancel()
            showing = Task { [weak self, weak map] in
                repeat {
                    try? await Task.sleep(for: .milliseconds(200))
                } while !Task.isCancelled && map?.bounds.isEmpty == true
                guard !Task.isCancelled, let self, let map else { return }
                showing = nil
                fit(area, on: map)
            }
        }

        private func fit(_ area: CoordinateBounds, on map: MarkerMapView) {
            let part = openPart(of: map)
            // A small part keeps most of itself for the route.
            let across = min(1, part.width / 390)
            let down = min(1, part.height / 480)
            let margin = Self.routeMargin
            let open = part.inset(
                by: UIEdgeInsets(
                    top: margin.top * down, left: margin.left * across,
                    bottom: margin.bottom * down, right: margin.right * across))
            guard !open.isEmpty else { return }
            map.setVisibleCoordinateBounds(
                area.forMapLibre,
                edgePadding: UIEdgeInsets(
                    top: open.minY, left: open.minX, bottom: map.bounds.maxY - open.maxY,
                    right: map.bounds.maxX - open.maxX),
                animated: !UIAccessibility.isReduceMotionEnabled, completionHandler: nil)
        }

        /// Lets the vehicles drive to their new places.
        private func drive() {
            let now = CACurrentMediaTime()
            glide.drive(
                to: shown.markers.vehicles, at: now,
                isStill: UIAccessibility.isReduceMotionEnabled)
            layers?.put(glide.places(at: now))
            guard glide.isDriving(at: now), driving == nil else { return }
            let link = CADisplayLink(target: self, selector: #selector(driveOn))
            // Slow enough for the battery: a bus moves a point or two each time.
            link.preferredFrameRateRange = .init(minimum: 15, maximum: 30, preferred: 30)
            link.add(to: .main, forMode: .common)
            driving = link
        }

        @objc private func driveOn() {
            let now = CACurrentMediaTime()
            layers?.put(glide.places(at: now))
            if !glide.isDriving(at: now) { park() }
        }

        private func park() {
            driving?.invalidate()
            driving = nil
        }

        func stop() {
            stopExpecting()
            showing?.cancel()
            revealing?.cancel()
            park()
        }

        /// Moves the map when the chosen marker stands under a panel. Waits a moment:
        /// when the phone turns or unfolds, the panels and the map change one by one.
        private func revealChosen(on map: MarkerMapView) {
            revealing?.cancel()
            revealing = Task { [weak self, weak map] in
                try? await Task.sleep(for: .milliseconds(150))
                guard !Task.isCancelled, let self, let map else { return }
                moveToChosen(on: map)
            }
        }

        private func moveToChosen(on map: MarkerMapView) {
            guard !hasLookedAway, showing == nil, let place = shown.markers.chosenPlace else {
                return
            }
            let open = openPart(of: map).inset(by: Self.margin)
            let point = map.point(of: place)
            guard !open.isEmpty, !open.contains(point) else { return }
            let middle = CGPoint(
                x: map.bounds.midX + point.x - open.midX,
                y: map.bounds.midY + point.y - open.midY)
            map.setCenter(
                map.convert(middle, toCoordinateFrom: map),
                animated: !UIAccessibility.isReduceMotionEnabled)
        }

        private func placeLabel(on map: MarkerMapView) {
            guard let place = shown.markers.chosenPlace else { return }
            layers?.putLabel(onLeft: map.point(of: place).x > map.bounds.midX)
        }

        private func openPart(of map: MarkerMapView) -> CGRect {
            let covered = shown.covered
            return map.bounds.inset(
                by: UIEdgeInsets(
                    top: covered.top, left: covered.leading, bottom: covered.bottom,
                    right: covered.trailing))
        }

        @objc private func tap(_ gesture: UITapGestureRecognizer) {
            guard let map = gesture.view as? MarkerMapView else { return }
            let point = gesture.location(in: map)
            let vehicle = nearest(to: point, in: MarkerLayers.vehicleLayers, on: map, radius: 27)
            let stop = nearest(to: point, in: MarkerLayers.stopLayers, on: map, radius: 19)
            // A vehicle stands on top of the stops.
            let isVehicle =
                if let vehicle, let stop {
                    vehicle.distance <= 0 || vehicle.distance <= stop.distance
                } else { vehicle != nil }
            shown.actions.choose(
                isVehicle ? vehicle.map { .vehicle($0.id) } : stop.map { .stop($0.id) })
        }

        /// The marker nearest to a finger, and how far it is from the marker's edge.
        private func nearest(
            to point: CGPoint, in layers: Set<String>, on map: MarkerMapView, radius: CGFloat
        ) -> (id: String, distance: CGFloat)? {
            let finger = CGRect(origin: point, size: .zero).insetBy(dx: -22, dy: -22)
            return map.visibleFeatures(in: finger, styleLayerIdentifiers: layers)
                .compactMap { feature in
                    guard let id = feature.identifier as? String else { return nil }
                    let there = map.convert(feature.coordinate, toPointTo: map)
                    return (id, hypot(there.x - point.x, there.y - point.y) - radius)
                }
                .min { $0.distance < $1.distance }
        }

        private func tellSight(of map: MarkerMapView, isRidersChoice: Bool) {
            guard !map.bounds.isEmpty else { return }
            let center = Coordinate(map.centerCoordinate)
            let corner = Coordinate(map.convert(.zero, toCoordinateFrom: map))
            let sight = MapSight(
                area: MapArea(center: center, radius: center.metres(to: corner)),
                showsMarkers: map.zoomLevel >= MarkerLayers.closest,
                isRidersChoice: isRidersChoice)
            let move = shown.actions.move
            // The map may move while SwiftUI draws, when nothing may change.
            Task { move(sight) }
        }

        /// Something new has to load. If it takes too long, the status says so.
        private func expectMap() {
            guard waiting == nil else { return }
            waiting = Task { [weak self] in
                try? await Task.sleep(for: Self.patience)
                guard !Task.isCancelled else { return }
                self?.waiting = nil
                self?.shown.status = .incomplete
            }
        }

        private func stopExpecting() {
            waiting?.cancel()
            waiting = nil
        }
    }

    extension MapCoordinator: @preconcurrency MLNMapViewDelegate {
        func mapView(_ mapView: MLNMapView, didFinishLoading style: MLNStyle) {
            addMarkers(to: style)
        }

        func mapView(
            _ mapView: MLNMapView, regionDidChangeWith reason: MLNCameraChangeReason,
            animated: Bool
        ) {
            expectMap()
            guard let map = mapView as? MarkerMapView else { return }
            let isRidersChoice = !reason.subtracting([.programmatic, .transitionCancelled]).isEmpty
            if isRidersChoice { hasLookedAway = true }
            map.forgetElements()
            placeLabel(on: map)
            tellSight(of: map, isRidersChoice: isRidersChoice)
        }

        func mapViewDidBecomeIdle(_ mapView: MLNMapView) {
            stopExpecting()
            if shown.status != .shown { shown.status = .shown }
        }

        func mapViewDidFailLoadingMap(_ mapView: MLNMapView, withError error: any Error) {
            stopExpecting()
            shown.status = .incomplete
        }
    }
#endif
