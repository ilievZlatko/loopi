import Foundation

/// A stop near a point, with what leaves it next.
public struct NearbyStop: Identifiable, Hashable, Codable, Sendable {
    public let stop: Stop
    /// In a straight line.
    public let metres: Double
    /// The soonest first.
    public let departures: [Departure]

    public var id: Stop.ID { stop.id }

    public init(stop: Stop, metres: Double, departures: [Departure]) {
        self.stop = stop
        self.metres = metres
        self.departures = departures
    }

    public func leaves(within minutes: Double, at now: Date) -> Bool {
        departures.contains { $0.minutesLeft(at: now) <= minutes }
    }

    /// About how long the walk takes, in whole minutes: streets are a third
    /// longer than the straight line, at 75 metres a minute.
    public var walkingMinutes: Int {
        Self.walkingMinutes(metres: metres)
    }

    static func walkingMinutes(metres: Double) -> Int {
        max(1, Int((metres * 1.3 / 75).rounded(.up)))
    }

    /// Where its next vehicles go, each place once. Tells apart the two stops
    /// of a street, which share a name.
    public var destinations: [String] {
        var seen = Set<String>()
        return departures.map(\.destination).filter { seen.insert($0).inserted }
    }
}
