import Foundation

/// A position as the phone gives it, with how good it is. It stays in memory.
public struct RiderFix: Hashable, Sendable {
    public let place: Coordinate
    /// How far off it can be, in metres. `nil` when the phone doesn't say.
    public let accuracy: Double?
    /// When the phone was there.
    public let at: Date?

    public init(place: Coordinate, accuracy: Double?, at: Date?) {
        self.place = place
        self.accuracy = accuracy
        self.at = at
    }

    /// Whether it is recent and sure enough to say where on the trip the rider is.
    public func isUsable(at now: Date) -> Bool {
        if let accuracy, accuracy > TripRules.weakFix { return false }
        if let at, now.timeIntervalSince(at) > TripRules.staleFix { return false }
        return true
    }
}
