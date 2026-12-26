/// The part of the map on the screen, as the circle around it.
public struct MapArea: Hashable, Sendable {
    public let center: Coordinate
    /// In metres.
    public let radius: Double

    public init(center: Coordinate, radius: Double) {
        self.center = center
        self.radius = radius
    }

    /// A larger circle, so that a small move needs no new answer, but at most
    /// `limit` metres.
    public func widened(limit: Double) -> MapArea {
        MapArea(center: center, radius: min(radius * 1.5, limit))
    }

    public func contains(_ other: MapArea) -> Bool {
        center.metres(to: other.center) + other.radius <= radius
    }
}
