import Foundation

/// A city's notices.
public struct CityAlerts: Hashable, Sendable {
    /// False when the city shares none, or they can't be read now. We know
    /// nothing then: never say that all is as planned.
    public let isAvailable: Bool
    /// Those that apply now first, then the coming ones.
    public let alerts: [ServiceAlert]
    public let askedAt: Date

    public init(isAvailable: Bool, alerts: [ServiceAlert], askedAt: Date) {
        self.isAvailable = isAvailable
        self.alerts = alerts
        self.askedAt = askedAt
    }

    /// The notices that name a line. None doesn't mean that nothing changed:
    /// a city's data can leave lines out.
    public func about(_ line: Line.ID) -> [ServiceAlert] {
        alerts.filter { $0.lines.contains { $0.id == line } }
    }

    /// The notices that name any of the rider's own lines, and the others.
    public func split(by own: Set<Line.ID>) -> (own: [ServiceAlert], others: [ServiceAlert]) {
        (
            alerts.filter { $0.names(any: own) },
            alerts.filter { !$0.names(any: own) }
        )
    }
}
