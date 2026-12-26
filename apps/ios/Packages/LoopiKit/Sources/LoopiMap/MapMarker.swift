import LoopiCore

/// Something on the map that the rider can choose.
public enum MapMarker: Hashable, Sendable {
    case stop(Stop.ID)
    case vehicle(Vehicle.ID)
}
