/// The rectangle a city's lines serve.
public struct CityArea: Hashable, Codable, Sendable {
    public let southWest: Coordinate
    public let northEast: Coordinate

    public init(southWest: Coordinate, northEast: Coordinate) {
        self.southWest = southWest
        self.northEast = northEast
    }

    public func contains(_ point: Coordinate) -> Bool {
        (southWest.latitude...northEast.latitude).contains(point.latitude)
            && (southWest.longitude...northEast.longitude).contains(point.longitude)
    }
}
