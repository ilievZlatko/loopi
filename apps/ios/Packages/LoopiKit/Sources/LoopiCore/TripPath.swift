import Foundation

/// The whole way of a journey, measured in metres from its start.
public struct TripPath: Hashable, Sendable {
    /// One leg of it.
    public struct Part: Hashable, Sendable {
        public let index: Int
        public let leg: JourneyLeg
        public let start: Double

        public var length: Double { leg.path.length }
        public var end: Double { start + length }
    }

    /// A stop where the rider can get off, and how far along the trip it is.
    public struct StopMark: Hashable, Sendable {
        public let stop: Stop
        public let distance: Double
    }

    public let parts: [Part]

    public init(_ journey: Journey) {
        var start = 0.0
        parts = journey.legs.enumerated().map { index, leg in
            defer { start += leg.path.length }
            return Part(index: index, leg: leg, start: start)
        }
    }

    public var length: Double { parts.last?.end ?? 0 }

    /// How far the rider is by the clock: at the start of a leg until it leaves,
    /// then evenly on to its end.
    public func distance(at now: Date) -> Double {
        for part in parts {
            if now < part.leg.start { return part.start }
            if now < part.leg.end {
                let share =
                    now.timeIntervalSince(part.leg.start)
                    / part.leg.end.timeIntervalSince(part.leg.start)
                return part.start + part.length * share
            }
        }
        return length
    }

    /// The nearest point of the way, anywhere on it.
    public func nearest(to place: Coordinate) -> RoutePath.Nearest? {
        parts.compactMap { nearest(to: place, on: $0) }.min { $0.away < $1.away }
    }

    /// How far along the way a place is, or `nil` when it isn't on it.
    public func distance(of place: Coordinate) -> Double? {
        nearest(to: place).flatMap { $0.away <= TripRules.offRoute ? $0.along : nil }
    }

    /// The same for a rider at a certain time. Where two legs run through the same
    /// street, it is the one they can be on now.
    public func distance(of place: Coordinate, at now: Date) -> Double? {
        let clock = part(at: distance(at: now))?.index
        // A vehicle can leave a little early.
        let possible = parts.filter { $0.leg.ride == nil || $0.leg.start <= now + 90 }
        let candidates = possible.compactMap { part in
            nearest(to: place, on: part).map {
                (point: $0, penalty: part.index == clock ? 0.0 : 30)
            }
        }
        .filter { $0.point.away <= TripRules.offRoute }
        let best = candidates.min { $0.point.away + $0.penalty < $1.point.away + $1.penalty }
        // Else they took an earlier vehicle.
        return best?.point.along ?? distance(of: place)
    }

    public func place(at distance: Double) -> Coordinate? {
        guard let part = part(at: distance) else { return nil }
        return part.leg.path.place(at: distance - part.start)
    }

    /// The leg at a distance. A place between two belongs to the later one.
    public func part(at distance: Double) -> Part? {
        parts.last { $0.start <= distance } ?? parts.first
    }

    /// The stops of a ride in order, where the rider gets off last.
    public func stops(of part: Part) -> [StopMark] {
        guard let ride = part.leg.ride else { return [] }
        let places = ride.path.distances(to: ride.between)
        return zip(ride.between, places).map {
            StopMark(stop: $0, distance: part.start + $1)
        } + [StopMark(stop: ride.to, distance: part.end)]
    }

    private func nearest(to place: Coordinate, on part: Part) -> RoutePath.Nearest? {
        part.leg.path.nearest(to: place).map {
            RoutePath.Nearest(away: $0.away, along: part.start + $0.along)
        }
    }
}
