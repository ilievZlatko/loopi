/// What a line runs with. The raw value is what the API calls it.
public enum VehicleMode: String, Codable, Sendable {
    case metro, tram, trolleybus, bus
    /// Also one that this version doesn't know yet.
    case other

    public init(named name: String) {
        self = Self(rawValue: name) ?? .other
    }
}
