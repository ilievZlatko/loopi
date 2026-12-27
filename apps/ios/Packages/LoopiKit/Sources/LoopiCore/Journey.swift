import Foundation

/// One way to get somewhere: walks, and rides if there are any.
public struct Journey: Identifiable, Hashable, Codable, Sendable {
    public let legs: [JourneyLeg]
    /// Whether the API finds it the best of its answer.
    public let isBest: Bool

    /// - Parameter legs: At least one.
    public init(legs: [JourneyLeg], isBest: Bool) {
        self.legs = legs
        self.isBest = isBest
    }

    /// Stays the same when the times change, so the rider's choice stays chosen.
    public var id: String {
        rides.isEmpty ? "walk" : rides.map { "\($0.tripID) \($0.from.id)" }.joined(separator: " ")
    }

    public var rides: [JourneyRide] { legs.compactMap(\.ride) }

    /// When the rider sets off.
    public var start: Date { legs.first?.start ?? .distantPast }
    /// When they are there.
    public var end: Date { legs.last?.end ?? .distantPast }
    public var seconds: TimeInterval { end.timeIntervalSince(start) }
    /// In whole minutes, never none.
    public var minutes: Int { max(1, Int((seconds / 60).rounded())) }

    /// How often the rider changes vehicles.
    public var changes: Int { max(0, rides.count - 1) }

    public var walkMetres: Double {
        legs.reduce(0) { sum, leg in
            if case .walk(let walk) = leg { sum + walk.metres } else { sum }
        }
    }

    /// How many minutes are left before the rider has to go. Below zero they are late.
    public func minutesToStart(at now: Date) -> Double {
        start.timeIntervalSince(now) / 60
    }

    /// The journey as we know it now. `nil` when it can't be made any more: the
    /// first vehicle has left, or by the timetable there is no time to change.
    func settled(at now: Date, askedAt: Date) -> Journey? {
        guard let first = rides.first else { return startingNow(now) }
        var legs = legs.map { leg in
            leg.ride.map { JourneyLeg.ride($0.settled(at: now, askedAt: askedAt)) } ?? leg
        }
        if legs != self.legs { legs = Self.withWalksMoved(legs) }
        let journey = Journey(legs: legs, isBest: isBest)
        let leaves = journey.rides.first?.start ?? first.start
        guard leaves.timeIntervalSince(now) > -Self.leavingFor, journey.hasTimeToChange else {
            return nil
        }
        return journey
    }

    /// How long a vehicle still counts as leaving, in seconds.
    private static let leavingFor: TimeInterval = 30

    /// A way on foot doesn't leave without the rider.
    private func startingNow(_ now: Date) -> Journey {
        guard start < now else { return self }
        let late = now.timeIntervalSince(start)
        let legs = legs.map { leg in
            if case .walk(let walk) = leg {
                JourneyLeg.walk(walk.moved(toStart: walk.start + late))
            } else {
                leg
            }
        }
        return Journey(legs: legs, isBest: isBest)
    }

    /// The rider walks to the first vehicle just in time, and on as soon as
    /// they get off.
    private static func withWalksMoved(_ legs: [JourneyLeg]) -> [JourneyLeg] {
        var moved = legs
        var arrived: Date?
        for index in legs.indices {
            switch legs[index] {
            case .ride(let ride):
                arrived = ride.end
            case .walk(let walk):
                if let start = arrived {
                    let walk = walk.moved(toStart: start)
                    moved[index] = .walk(walk)
                    arrived = walk.end
                } else if let ride = legs[index...].lazy.compactMap(\.ride).first {
                    moved[index] = .walk(walk.moved(toEnd: ride.start))
                }
            }
        }
        return moved
    }

    private var hasTimeToChange: Bool {
        zip(legs, legs.dropFirst()).allSatisfy { leg, next in
            next.ride == nil || leg.end.timeIntervalSince(next.start) <= Self.leavingFor
        }
    }
}
