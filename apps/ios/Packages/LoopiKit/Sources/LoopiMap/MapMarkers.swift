import LoopiCore

/// Everything Loopi draws on the map.
public struct MapMarkers: Equatable, Sendable {
    public var stops: [Stop]
    public var vehicles: [Vehicle]
    public var rider: Coordinate?
    public var route: MapRoute?
    public var chosen: MapMarker?

    public init(
        stops: [Stop] = [], vehicles: [Vehicle] = [], rider: Coordinate? = nil,
        route: MapRoute? = nil, chosen: MapMarker? = nil
    ) {
        self.stops = stops
        self.vehicles = vehicles
        self.rider = rider
        self.route = route
        self.chosen = chosen
    }

    var chosenStop: Stop? {
        guard case .stop(let id) = chosen else { return nil }
        return stops.first { $0.id == id }
    }

    var chosenVehicle: Vehicle? {
        guard case .vehicle(let id) = chosen else { return nil }
        return vehicles.first { $0.id == id }
    }

    var chosenPlace: Coordinate? {
        chosenStop?.location ?? chosenVehicle?.location
    }
}
