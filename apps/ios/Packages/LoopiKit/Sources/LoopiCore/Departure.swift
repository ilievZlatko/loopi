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
    /// The vehicle to follow. Only with a live time.
    public let vehicleID: Vehicle.ID?

    /// Stays the same when the time changes, so a row keeps its place.
    public var id: String { "\(tripID) \(scheduledTime.timeIntervalSince1970)" }

    public init(
        tripID: String, lineID: String, line: String, mode: VehicleMode, destination: String,
        time: Date, scheduledTime: Date, certainty: Certainty, seenAt: Date?,
        vehicleID: Vehicle.ID? = nil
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
        self.vehicleID = vehicleID
    }

    /// How many minutes are left, with fractions. Below zero it has left.
    public func minutesLeft(at now: Date) -> Double {
        time.timeIntervalSince(now) / 60
    }

    /// How late it is, in whole minutes. The timetable's own time is never late.
    public var minutesLate: Int {
        certainty == .scheduled ? 0 : time.minutesLate(for: scheduledTime)
    }

    /// The same departure as we know it now: a time that comes from a vehicle
    /// we haven't heard from for too long falls back to the timetable's.
    func settled(at now: Date, answeredAt: Date) -> Departure {
        guard certainty != .scheduled,
            !(seenAt ?? answeredAt).isFresh(at: now)
        else { return self }
        return Departure(
            tripID: tripID, lineID: lineID, line: line, mode: mode, destination: destination,
            time: scheduledTime, scheduledTime: scheduledTime, certainty: .scheduled, seenAt: nil)
    }
}

extension [Departure] {
    /// As we know them now: without what has left, and without live times that
    /// are too old.
    func current(at now: Date, answeredAt: Date) -> [Departure] {
        map { $0.settled(at: now, answeredAt: answeredAt) }
            .filter { $0.minutesLeft(at: now) > -Self.leavingFor }
            .sorted { $0.time < $1.time }
    }

    /// How long a vehicle still counts as leaving, in minutes.
    private static let leavingFor = 0.5
}
