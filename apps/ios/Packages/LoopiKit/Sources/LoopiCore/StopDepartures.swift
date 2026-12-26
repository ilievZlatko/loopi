import Foundation

/// What leaves one stop next.
public struct StopDepartures: Hashable, Sendable {
    /// The moment the list is for.
    public let at: Date
    /// Whether any time comes from an earlier week, because the timetable has ended.
    public let isFromEndedTimetable: Bool
    /// The soonest first, within 24 hours.
    public let departures: [Departure]

    public init(at: Date, isFromEndedTimetable: Bool, departures: [Departure]) {
        self.at = at
        self.isFromEndedTimetable = isFromEndedTimetable
        self.departures = departures
    }

    /// One list of what leaves a pole that has several ids. `nil` for none.
    public init?(merging parts: [StopDepartures]) {
        guard let oldest = parts.map(\.at).min() else { return nil }
        self.init(
            at: oldest, isFromEndedTimetable: parts.contains(where: \.isFromEndedTimetable),
            departures: parts.flatMap(\.departures).sorted { $0.time < $1.time })
    }

    /// As we know it now: without what has left, and without live times that are too old.
    public func current(at now: Date) -> StopDepartures {
        StopDepartures(
            at: at, isFromEndedTimetable: isFromEndedTimetable,
            departures: departures.current(at: now, answeredAt: at))
    }

    /// Whether everything we knew has left. What comes next is then unknown,
    /// which isn't the same as nothing.
    public func hasRunOut(at now: Date) -> Bool {
        !departures.isEmpty && current(at: now).departures.isEmpty
    }
}
