/// Where riders get on and off. A street has one for each direction, often with
/// the same name.
public struct Stop: Identifiable, Hashable, Codable, Sendable {
    public let id: String
    public let name: String
    public let location: Coordinate

    public init(id: String, name: String, location: Coordinate) {
        self.id = id
        self.name = name
        self.location = location
    }
}
