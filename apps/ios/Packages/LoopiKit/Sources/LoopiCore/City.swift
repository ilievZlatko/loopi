/// A city Loopi works in. Which ones there are is the API's to say, so a new
/// city shows up in apps that are already installed.
public struct City: Identifiable, Hashable, Sendable {
    /// Every line, stop and trip id in the city starts with it: `varna:1000`.
    public let id: String
    public let names: [Language: String]
    /// Where the map opens without the rider's position.
    public let center: Coordinate
    public let timeZone: String
    /// Whether any of its lines has live times or positions right now.
    public let isLive: Bool

    public init(
        id: String, names: [Language: String], center: Coordinate, timeZone: String, isLive: Bool
    ) {
        self.id = id
        self.names = names
        self.center = center
        self.timeZone = timeZone
        self.isLive = isLive
    }

    public func name(in language: Language) -> String {
        names[language] ?? names[.english] ?? id
    }
}
