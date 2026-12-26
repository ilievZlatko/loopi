import Foundation

/// One vehicle leaving one stop.
public struct Departure: Identifiable, Hashable, Codable, Sendable {
    public let tripID: String
    public let lineID: String
    /// The number on the front of the vehicle, such as `17` or `M3`.
    public let line: String
    public let mode: VehicleMode
    public let destination: String
    /// When it leaves. `certainty` says how we know.
    public let time: Date
    public let scheduledTime: Date
    public let certainty: Certainty
    /// When the vehicle was last heard from.
    public let seenAt: Date?

    /// Stays the same when the time changes, so a row keeps its place.
    public var id: String { "\(tripID) \(scheduledTime.timeIntervalSince1970)" }

    public init(
        tripID: String, lineID: String, line: String, mode: VehicleMode, destination: String,
        time: Date, scheduledTime: Date, certainty: Certainty, seenAt: Date?
    ) {
        self.tripID = tripID
        self.lineID = lineID
        self.line = line
        self.mode = mode
        self.destination = destination
        self.time = time
        self.scheduledTime = scheduledTime
        self.certainty = certainty
        self.seenAt = seenAt
    }

    /// How many minutes are left, with fractions. Below zero it has left.
    public func minutesLeft(at now: Date) -> Double {
        time.timeIntervalSince(now) / 60
    }

    /// How late it is, in whole minutes. The timetable's own time is never late.
    public var minutesLate: Int {
        guard certainty != .scheduled else { return 0 }
        return max(0, Int((time.timeIntervalSince(scheduledTime) / 60).rounded()))
    }

    /// The same departure as we know it now: a time that comes from a vehicle
    /// we haven't heard from for too long falls back to the timetable's.
    func settled(at now: Date, answeredAt: Date) -> Departure {
        guard certainty != .scheduled,
            now.timeIntervalSince(seenAt ?? answeredAt) > Self.freshFor
        else { return self }
        return Departure(
            tripID: tripID, lineID: lineID, line: line, mode: mode, destination: destination,
            time: scheduledTime, scheduledTime: scheduledTime, certainty: .scheduled, seenAt: nil)
    }

    /// How long live news counts, in seconds (`project-scope.md`, 2.1).
    private static let freshFor: TimeInterval = 90
}
