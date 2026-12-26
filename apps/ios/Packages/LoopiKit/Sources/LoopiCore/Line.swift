/// A line of a city, such as bus 17 or metro M3.
public struct Line: Identifiable, Hashable, Codable, Sendable {
    public let id: String
    /// The number on the front of the vehicle.
    public let name: String
    public let mode: VehicleMode
    /// Where it starts and ends. For a line that loops, the stop farthest from its start.
    public let from: String
    public let to: String
    /// Whether we know now where its vehicles are or when they come.
    public let isLive: Bool

    public init(
        id: String, name: String, mode: VehicleMode, from: String, to: String, isLive: Bool
    ) {
        self.id = id
        self.name = name
        self.mode = mode
        self.from = from
        self.to = to
        self.isLive = isLive
    }

    /// The line as we know it without news: whether it is live now, we can't tell.
    public var withoutNews: Line {
        Line(id: id, name: name, mode: mode, from: from, to: to, isLive: false)
    }
}
