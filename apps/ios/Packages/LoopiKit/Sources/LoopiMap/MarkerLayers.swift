#if os(iOS)
    import LoopiCore
    @preconcurrency import MapLibre

    /// Loopi's markers in one loaded map style. A new style starts empty and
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
        }

        static let stopLayers: Set = [Name.stop, Name.stopFar]
        static let vehicleLayers: Set = [Name.vehicle, Name.vehicleFar]

        private let style: MLNStyle
        private let images: MarkerImages
        private var shown = MapMarkers()
        private var linesDrawn = Set<String>()
        private var label: MLNSymbolStyleLayer?
        private var isLabelOnLeft: Bool?

        private let stops = MLNShapeSource(identifier: Name.stop, shape: nil)
        private let vehicles = MLNShapeSource(identifier: Name.vehicle, shape: nil)
        private let rider = MLNShapeSource(identifier: Name.rider, shape: nil)
        private let chosen = MLNShapeSource(identifier: Name.chosen, shape: nil)

        init(in style: MLNStyle, look: MarkerLook) {
            self.style = style
            images = MarkerImages(look: look)
            for source in [stops, vehicles, rider, chosen] { style.addSource(source) }
            for (image, name) in [
                (images.stop, Name.stop), (images.stopFar, Name.stopFar),
                (images.vehicleFar, Name.vehicleFar), (images.rider, Name.rider),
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

            layer(Name.rider, rider, image: Name.rider)

            let vehicleFar = layer(Name.vehicleFar, vehicles, image: Name.vehicleFar)
            vehicleFar.minimumZoomLevel = Float(Self.closest)
            vehicleFar.maximumZoomLevel = Float(Self.near)
            let vehicle = layer(Name.vehicle, vehicles)
            vehicle.minimumZoomLevel = Float(Self.near)
            vehicle.iconScale = growing(from: 0.7, to: 1, until: 16)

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
            if markers.vehicles != shown.vehicles {
                vehicles.shape = MLNShapeCollectionFeature(
                    shapes: markers.vehicles.map {
                        point(at: $0.location, id: $0.id, image: picture(of: $0))
                    })
            }
            if markers.rider != shown.rider {
                rider.shape = markers.rider.map { point(at: $0, id: Name.rider) }
            }
            if markers.chosenStop != shown.chosenStop
                || markers.chosenVehicle != shown.chosenVehicle
            {
                chosen.shape = chosenPoint(in: markers)
            }
            shown = markers
        }

        private func chosenPoint(in markers: MapMarkers) -> MLNPointFeature? {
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
            if linesDrawn.insert(name).inserted, let image = images.vehicle(vehicle) {
                style.setImage(image, forName: name)
            }
            return name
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
