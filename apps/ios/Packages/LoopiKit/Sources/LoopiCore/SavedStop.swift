/// A stop the rider saved.
public struct SavedStop: Identifiable, Hashable, Codable, Sendable {
    public let stop: Stop
    /// Every id of its pole.
    public let ids: [Stop.ID]

    public var id: Stop.ID { stop.id }

    public init(stop: Stop, ids: [Stop.ID]) {
        self.stop = stop
        self.ids = ids
    }
}
