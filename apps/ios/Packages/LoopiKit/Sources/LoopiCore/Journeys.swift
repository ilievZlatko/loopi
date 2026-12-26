import Foundation

/// The ways to get from one place to another.
public struct Journeys: Hashable, Sendable {
    /// The best first. Empty when we found none.
    public let all: [Journey]
    /// Whether the times come from an earlier week, because the timetable has ended.
    public let isFromEndedTimetable: Bool
    /// When we asked.
    public let askedAt: Date

    public init(all: [Journey], isFromEndedTimetable: Bool, askedAt: Date) {
        self.all = all
        self.isFromEndedTimetable = isFromEndedTimetable
        self.askedAt = askedAt
    }

    /// Those that can still be made, as we know them now: without news that is too old.
    public func current(at now: Date) -> [Journey] {
        all.compactMap { $0.settled(at: now, askedAt: askedAt) }
    }

    /// Whether everything we knew has left. What comes next is then unknown,
    /// which isn't the same as no way.
    public func hasRunOut(at now: Date) -> Bool {
        !all.isEmpty && current(at: now).isEmpty
    }

    /// One of them, also after its vehicle has left: the rider may be in it. Then
    /// with the timetable's times, unless we have news.
    public func journey(_ id: Journey.ID, at now: Date) -> Journey? {
        guard let known = all.first(where: { $0.id == id }) else { return nil }
        return known.settled(at: now, askedAt: askedAt) ?? known.withoutNews
    }
}

extension Journey {
    /// By the timetable alone.
    public var withoutNews: Journey {
        // Whatever we heard is too old a year later.
        let legs = legs.map { leg in
            leg.ride.map {
                JourneyLeg.ride($0.settled(at: .distantFuture, askedAt: .distantPast))
            } ?? leg
        }
        return Journey(legs: legs, isBest: isBest)
    }
}
