import Foundation

/// Something to tell the rider at the right moment, also when the phone is locked.
public struct TripAlert: Identifiable, Hashable, Sendable {
    public enum Kind: String, Codable, Sendable {
        /// Time to go to the first stop.
        case leave
        /// The vehicle comes in two minutes.
        case busDue
        /// The next stop is theirs.
        case getOffNext
        case arrived
    }

    /// Stays the same for the whole trip, so that each is told once.
    public let id: String
    public let kind: Kind
    /// Which leg it is about.
    public let leg: Int?
    /// Where to get on or off.
    public let stop: Stop?
    /// When to tell it by the clock.
    public let due: Date
    /// From then on it is of no use.
    public let until: Date?
    /// Once the rider is so far along, it is due, whatever the clock says.
    let from: Double?
    /// So far along it is of no use.
    let past: Double?

    init(
        _ kind: Kind, leg: Int? = nil, stop: Stop? = nil, due: Date, until: Date? = nil,
        from: Double? = nil, past: Double? = nil
    ) {
        id = leg.map { "\(kind.rawValue)-\($0)" } ?? kind.rawValue
        self.kind = kind
        self.leg = leg
        self.stop = stop
        self.due = due
        self.until = until
        self.from = from
        self.past = past
    }

    /// - Parameter distance: How far along the rider is, when we really know it.
    func isDue(at now: Date, distance: Double?) -> Bool {
        if let until, now >= until { return false }
        if let past, let distance, distance >= past { return false }
        if now >= due { return true }
        guard let from, let distance else { return false }
        return distance >= from
    }
}

extension TripPath {
    /// All that there is to tell on the way.
    public func alerts() -> [TripAlert] {
        var alerts: [TripAlert] = []
        for part in parts {
            guard let ride = part.leg.ride else { continue }
            alerts.append(
                TripAlert(
                    .busDue, leg: part.index, stop: ride.from, due: ride.start - TripRules.due,
                    until: ride.start))
            // As the vehicle leaves the stop before theirs. With none between, a
            // minute before it is there.
            let before = stops(of: part).dropLast().last
            alerts.append(
                TripAlert(
                    .getOffNext, leg: part.index, stop: ride.to,
                    due: before.map { time(at: $0.distance, on: part) } ?? ride.end - 60,
                    from: before?.distance, past: part.end))
        }
        if let end = parts.last?.leg.end {
            alerts.append(
                TripAlert(.arrived, due: end, from: max(0, length - TripRules.arrived)))
        }
        return alerts
    }

    /// When a vehicle is at a place by its times at both ends.
    func time(at distance: Double, on part: Part) -> Date {
        guard part.length > 0 else { return part.leg.end }
        let share = min(max((distance - part.start) / part.length, 0), 1)
        return part.leg.start + part.leg.end.timeIntervalSince(part.leg.start) * share
    }
}

extension [TripAlert] {
    /// Those to tell now.
    public func due(at now: Date, distance: Double?, told: Set<TripAlert.ID>) -> [TripAlert] {
        filter { !told.contains($0.id) && $0.isDue(at: now, distance: distance) }
    }

    /// Those that still lie ahead by the clock.
    public func ahead(of now: Date) -> [TripAlert] {
        filter { $0.due > now }
    }
}
