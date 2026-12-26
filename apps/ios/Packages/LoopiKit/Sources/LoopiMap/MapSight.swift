import LoopiCore

/// What the map shows now.
public struct MapSight: Equatable, Sendable {
    public let area: MapArea
    /// Whether it is close enough for stops and vehicles.
    public let showsMarkers: Bool
    /// Whether the rider moved it there, and not the app.
    public let isRidersChoice: Bool
}
