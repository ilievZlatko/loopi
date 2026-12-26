#if os(iOS)
    import LoopiCore
    @preconcurrency import MapLibre

    /// Loopi's markers and the route in one loaded map style. A new style starts empty and
    /// needs new ones.
    @MainActor final class MarkerLayers {
        /// Closer than this the markers show. From farther away they would only
        /// cover the city, and one answer couldn't hold all its vehicles.
        static let closest = 12.5
        /// Closer than this they have their icons and numbers.
        private static let near = 13.6

        private enum Name {
            static let stop = "loopi-stop"
            static let stopFar = "loopi-stop-far"
            static let vehicle = "loopi-vehicle"
            static let vehicleFar = "loopi-vehicle-far"
            static let rider = "loopi-rider"
            static let chosen = "loopi-chosen"
            static let label = "loopi-label"
            static let routeStop = "loopi-route-stop"
            static let routeEnd = "loopi-route-end"
            static let routeName = "loopi-route-name"
            static let routeNumber = "loopi-route-number"
            static let routePoint = "loopi-route-point"
            static let start = "loopi-start"
            static let finish = "loopi-finish"
        }

        static let stopLayers: Set = [
            Name.stop, Name.stopFar, Name.routeStop, Name.routeEnd,
        ]
        static let vehicleLayers: Set = [Name.vehicle, Name.vehicleFar]

        private let style: MLNStyle
        private let images: MarkerImages
        private let route: RouteLayers
        private var shown = MapMarkers()
        private var drawn = Set<String>()
        private var label: MLNSymbolStyleLayer?
        private var isLabelOnLeft: Bool?
        private var vehicleLayer: MLNSymbolStyleLayer?
        private var vehiclePoints: [Vehicle.ID: MLNPointFeature] = [:]
        private var chosenPoint: MLNPointFeature?

        private let stops = MLNShapeSource(identifier: Name.stop, shape: nil)
        private let vehicles = MLNShapeSource(identifier: Name.vehicle, shape: nil)
        private let rider = MLNShapeSource(identifier: Name.rider, shape: nil)
        private let chosen = MLNShapeSource(identifier: Name.chosen, shape: nil)
        private let routeStops = MLNShapeSource(identifier: Name.routeStop, shape: nil)
        private let routeEnds = MLNShapeSource(identifier: Name.routeEnd, shape: nil)
        private let routeNumbers = MLNShapeSource(identifier: Name.routeNumber, shape: nil)
        private let routePoints = MLNShapeSource(identifier: Name.routePoint, shape: nil)

        init(in style: MLNStyle, look: MarkerLook) {
            self.style = style
            images = MarkerImages(look: look)
            route = RouteLayers(in: style, scheme: look.scheme)
            for source in [
                stops, vehicles, rider, chosen, routeStops, routeEnds, routeNumbers, routePoints,
            ] {
                style.addSource(source)
            }
            for (image, name) in [
                (images.stop, Name.stop), (images.stopFar, Name.stopFar),
                (images.vehicleFar, Name.vehicleFar), (images.rider, Name.rider),
                (images.start, Name.start), (images.finish, Name.finish),
            ] {
                if let image { style.setImage(image, forName: name) }
            }
            addLayers()
        }

        private func addLayers() {
            // Every stop is a small square, and those with room around them have
            // their icon on top.
            let stopFar = layer(Name.stopFar, stops, image: Name.stopFar)
            stopFar.minimumZoomLevel = Float(Self.closest)
            stopFar.iconScale = growing(from: 0.6, to: 1, until: 15)

            let stop = layer(Name.stop, stops, image: Name.stop)
            stop.minimumZoomLevel = Float(Self.near)
            stop.iconAllowsOverlap = NSExpression(forConstantValue: false)
            stop.iconScale = growing(from: 0.7, to: 1, until: 16)
            // The picture's shadow may lie over another one's.
            stop.iconPadding = NSExpression(forConstantValue: -12)

            style.addLayer(route.dots(Name.routeStop, routeStops))
            let end = layer(Name.routeEnd, routeEnds, image: Name.stop)
            end.iconScale = NSExpression(forConstantValue: 1)
            let endName = layer(Name.routeName, routeEnds)
            endName.iconAnchor = NSExpression(forConstantValue: "top")
            // A journey with changes has many names. Where they would cover each
            // other, only one shows; closer, there is room for all.
            endName.iconAllowsOverlap = NSExpression(forConstantValue: false)
            endName.iconIgnoresPlacement = NSExpression(forConstantValue: false)
            endName.iconOffset = NSExpression(
                forConstantValue: NSValue(cgVector: CGVector(dx: 0, dy: 8)))

            layer(Name.routeNumber, routeNumbers)
            layer(Name.rider, rider, image: Name.rider)
            layer(Name.routePoint, routePoints)

            let vehicleFar = layer(Name.vehicleFar, vehicles, image: Name.vehicleFar)
            vehicleFar.minimumZoomLevel = Float(Self.closest)
            vehicleFar.maximumZoomLevel = Float(Self.near)
            let vehicle = layer(Name.vehicle, vehicles)
            vehicle.minimumZoomLevel = Float(Self.near)
            vehicle.iconScale = growing(from: 0.7, to: 1, until: 16)
            vehicleLayer = vehicle

            layer(Name.chosen, chosen).iconScale = NSExpression(forConstantValue: 1.3)
            let label = layer(Name.label, chosen, image: Name.label)
            label.predicate = NSPredicate(format: "hasLabel == YES")
            self.label = label
            putLabel(onLeft: false)
        }

        /// The name of the chosen stop stands on the side where there's room.
        func putLabel(onLeft: Bool) {
            guard onLeft != isLabelOnLeft else { return }
            isLabelOnLeft = onLeft
            label?.iconAnchor = NSExpression(forConstantValue: onLeft ? "right" : "left")
            label?.iconOffset = NSExpression(
                forConstantValue: NSValue(cgVector: CGVector(dx: onLeft ? -14 : 14, dy: 0)))
        }

        /// A layer that always shows all its markers. Names of streets make way for
        /// the stops only: a bus drives over them.
        @discardableResult private func layer(
            _ name: String, _ source: MLNShapeSource, image: String? = nil
        ) -> MLNSymbolStyleLayer {
            let layer = MLNSymbolStyleLayer(identifier: name, source: source)
            layer.iconImageName =
                image.map { NSExpression(forConstantValue: $0) }
                ?? NSExpression(
                    forKeyPath: "image")
            layer.iconAllowsOverlap = NSExpression(forConstantValue: true)
            layer.iconIgnoresPlacement = NSExpression(forConstantValue: name != Name.stop)
            style.addLayer(layer)
            return layer
        }

        private func growing(from small: Double, to large: Double, until zoom: Double)
            -> NSExpression
        {
            NSExpression(
                forMLNInterpolating: .zoomLevelVariable, curveType: .linear, parameters: nil,
                stops: NSExpression(forConstantValue: [Self.closest: small, zoom: large]))
        }

        func show(_ markers: MapMarkers) {
            if markers.stops != shown.stops {
                stops.shape = MLNShapeCollectionFeature(
                    shapes: markers.stops.map { point(at: $0.location, id: $0.id) })
            }
            if markers.rider != shown.rider {
                rider.shape = markers.rider.map { point(at: $0, id: Name.rider) }
            }
            if markers.route != shown.route { show(markers.route) }
            if markers.vehicles != shown.vehicles {
                vehiclePoints = Dictionary(
                    markers.vehicles.map {
                        ($0.id, point(at: $0.location, id: $0.id, image: picture(of: $0)))
                    }, uniquingKeysWith: { first, _ in first })
            }
            if markers.chosenStop != shown.chosenStop
                || markers.chosenVehicle != shown.chosenVehicle
            {
                chosenPoint = makeChosenPoint(in: markers)
                chosen.shape = chosenPoint
            }
            shown = markers
        }

        /// Puts the vehicles where they are at this moment of their drive.
        func put(_ places: [Vehicle.ID: Coordinate]) {
            for (id, place) in places { vehiclePoints[id]?.coordinate = place.forMapLibre }
            // Without a shape of its own, the map would keep the last one.
            vehicles.shape = MLNShapeCollectionFeature(shapes: Array(vehiclePoints.values))
            if let vehicle = shown.chosenVehicle, let place = places[vehicle.id],
                let chosenPoint
            {
                chosenPoint.coordinate = place.forMapLibre
                chosen.shape = chosenPoint
            }
        }

        private func show(_ latest: MapRoute?) {
            route.show(latest)
            routeStops.shape = MLNShapeCollectionFeature(
                shapes: (latest?.dots ?? []).map { point(at: $0.location, id: $0.id) })
            routeEnds.shape = MLNShapeCollectionFeature(
                shapes: (latest?.named ?? []).map { named in
                    let picture = "\(Name.routeName)-\(named.name)"
                    if !named.name.isEmpty { draw(picture) { $0.name(named.name) } }
                    return point(
                        at: named.stop.location, id: named.stop.id,
                        image: named.name.isEmpty ? nil : picture)
                })
            routeNumbers.shape = MLNShapeCollectionFeature(
                shapes: (latest?.numbers ?? []).map { number in
                    let picture = "\(Name.routeNumber)-\(number.line)"
                    draw(picture) { $0.number(number.line) }
                    return point(at: number.place, id: picture, image: picture)
                })
            let ends = [(latest?.start, Name.start), (latest?.end, Name.finish)]
            routePoints.shape = MLNShapeCollectionFeature(
                shapes: ends.compactMap { place, picture in
                    place.map { point(at: $0, id: picture, image: picture) }
                })
            // A whole line shows its vehicles from any distance.
            vehicleLayer?.minimumZoomLevel = latest == nil ? Float(Self.near) : 0
        }

        private func makeChosenPoint(in markers: MapMarkers) -> MLNPointFeature? {
            if let stop = markers.chosenStop {
                if let label = images.name(stop.name) {
                    style.setImage(label, forName: Name.label)
                }
                return point(at: stop.location, id: stop.id, image: Name.stop, hasLabel: true)
            }
            return markers.chosenVehicle.map {
                point(at: $0.location, id: $0.id, image: picture(of: $0))
            }
        }

        private func point(
            at place: Coordinate, id: String, image: String? = nil, hasLabel: Bool = false
        ) -> MLNPointFeature {
            let point = MLNPointFeature()
            point.coordinate = place.forMapLibre
            point.identifier = id
            var attributes: [String: Any] = ["hasLabel": hasLabel]
            attributes["image"] = image
            point.attributes = attributes
            return point
        }

        /// The name of the picture of a vehicle, drawn when its line first shows up.
        private func picture(of vehicle: Vehicle) -> String {
            let name = "\(Name.vehicle)-\(vehicle.mode.rawValue)-\(vehicle.line)"
            draw(name) { $0.vehicle(vehicle) }
            return name
        }

        /// Draws a picture when it is first needed.
        private func draw(_ name: String, _ image: (MarkerImages) -> UIImage?) {
            guard drawn.insert(name).inserted, let image = image(images) else { return }
            style.setImage(image, forName: name)
        }
    }

    extension Coordinate {
        var forMapLibre: CLLocationCoordinate2D {
            CLLocationCoordinate2D(latitude: latitude, longitude: longitude)
        }

        init(_ place: CLLocationCoordinate2D) {
            self.init(latitude: place.latitude, longitude: place.longitude)
        }
    }
#endif
