import Foundation

/// A vehicle that tells where it is. Never one that the timetable only puts there.
public struct Vehicle: Identifiable, Hashable, Sendable {
    /// Where it goes next, as far as we know.
    public struct Call: Hashable, Sendable {
        public let stop: Stop
        public let time: Date?
        public let scheduledTime: Date?

        public init(stop: Stop, time: Date?, scheduledTime: Date?) {
            self.stop = stop
            self.time = time
            self.scheduledTime = scheduledTime
        }

        /// How many minutes are left, with fractions.
        public func minutesLeft(at now: Date) -> Double? {
            time.map { $0.timeIntervalSince(now) / 60 }
        }
    }

    public let id: String
    public let tripID: String
    public let lineID: String
    /// Which way of its line it goes: the id of a `LineDirection`.
    public let direction: Int
    /// The number on the front of the vehicle, such as `17` or `M3`.
    public let line: String
    public let mode: VehicleMode
    public let destination: String
    public let location: Coordinate
    /// When it was there.
    public let seenAt: Date
    public let next: Call?

    public init(
        id: String, tripID: String, lineID: String, direction: Int = 0, line: String,
        mode: VehicleMode,
        destination: String, location: Coordinate, seenAt: Date, next: Call?
    ) {
        self.id = id
        self.tripID = tripID
        self.lineID = lineID
        self.direction = direction
        self.line = line
        self.mode = mode
        self.destination = destination
        self.location = location
        self.seenAt = seenAt
        self.next = next
    }

    /// Whether its position is new enough to show.
    public func isLive(at now: Date) -> Bool {
        seenAt.isFresh(at: now)
    }

    /// How late it is, in whole minutes, as far as we know.
    public var minutesLate: Int {
        guard let time = next?.time, let scheduled = next?.scheduledTime else { return 0 }
        return time.minutesLate(for: scheduled)
    }
}
