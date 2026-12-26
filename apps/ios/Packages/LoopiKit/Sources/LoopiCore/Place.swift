/// An address or a place that a search found.
public struct Place: Identifiable, Hashable, Codable, Sendable {
    public let id: String
    /// Its name, or its street and number.
    public let name: String
    /// The rest of the address. Empty when there is nothing to add.
    public let address: String
    public let location: Coordinate

    public init(id: String, name: String, address: String, location: Coordinate) {
        self.id = id
        self.name = name
        self.address = address
        self.location = location
    }
}
