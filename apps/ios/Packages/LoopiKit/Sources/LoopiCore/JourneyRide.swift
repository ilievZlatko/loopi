import Foundation

/// A part of a journey in one vehicle.
public struct JourneyRide: Hashable, Codable, Sendable {
    public let tripID: String
    public let lineID: Line.ID
    /// The number on the front of the vehicle.
    public let line: String
    public let mode: VehicleMode
    /// What the vehicle says it goes to.
    public let destination: String
    public let from: Stop
    public let to: Stop
    /// The stops between them, in order.
    public let between: [Stop]
    public let start: Date
    public let end: Date
    public let scheduledStart: Date
    public let scheduledEnd: Date
    /// How we know the times.
    public let certainty: Certainty
    /// When the vehicle was last heard from.
    public let seenAt: Date?
    /// The vehicle to follow. Only with a live time.
    public let vehicleID: Vehicle.ID?
    public let metres: Double
    /// The streets it drives through.
    public let path: RoutePath

    public init(
        tripID: String, lineID: Line.ID, line: String, mode: VehicleMode, destination: String,
        from: Stop, to: Stop, between: [Stop], start: Date, end: Date, scheduledStart: Date,
        scheduledEnd: Date, certainty: Certainty, seenAt: Date?, vehicleID: Vehicle.ID?,
        metres: Double, path: RoutePath
    ) {
        self.tripID = tripID
        self.lineID = lineID
        self.line = line
        self.mode = mode
        self.destination = destination
        self.from = from
        self.to = to
        self.between = between
        self.start = start
        self.end = end
        self.scheduledStart = scheduledStart
        self.scheduledEnd = scheduledEnd
        self.certainty = certainty
        self.seenAt = seenAt
        self.vehicleID = vehicleID
        self.metres = metres
        self.path = path
    }

    public var seconds: TimeInterval { end.timeIntervalSince(start) }

    /// How late it leaves, in whole minutes. The timetable's own time is never late.
    public var minutesLate: Int {
        certainty == .scheduled ? 0 : start.minutesLate(for: scheduledStart)
    }

    /// The same ride as we know it now: news that is too old falls back to the
    /// timetable, as with a `Departure`.
    func settled(at now: Date, askedAt: Date) -> JourneyRide {
        guard certainty != .scheduled, !(seenAt ?? askedAt).isFresh(at: now) else { return self }
        return with(start: scheduledStart, end: scheduledEnd, certainty: .scheduled)
    }

    /// The same ride at other times.
    func with(
        start: Date, end: Date, certainty: Certainty, seenAt: Date? = nil,
        vehicleID: Vehicle.ID? = nil
    ) -> JourneyRide {
        JourneyRide(
            tripID: tripID, lineID: lineID, line: line, mode: mode, destination: destination,
            from: from, to: to, between: between, start: start, end: end,
            scheduledStart: scheduledStart, scheduledEnd: scheduledEnd, certainty: certainty,
            seenAt: seenAt, vehicleID: vehicleID, metres: metres, path: path)
    }
}
