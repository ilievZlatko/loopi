import Foundation

/// What the rider does now.
public enum TripStep: Hashable, Sendable {
    /// Nothing yet: the trip starts later.
    case leave(at: Date)
    /// - Parameter next: The ride it leads to. `nil` on the way to the end.
    case walk(JourneyWalk, next: JourneyRide?)
    /// At the stop.
    case wait(JourneyRide)
    case ride(JourneyRide)
    case arrived

    /// When it is over.
    public var end: Date? {
        switch self {
        case .leave(let time): time
        case .walk(let walk, _): walk.end
        case .wait(let ride): ride.start
        case .ride(let ride): ride.end
        case .arrived: nil
        }
    }

    /// The ride that it is about.
    public var ride: JourneyRide? {
        switch self {
        case .walk(_, let next): next
        case .wait(let ride), .ride(let ride): ride
        case .leave, .arrived: nil
        }
    }
}

extension Journey {
    /// The step by the clock alone.
    public func step(at now: Date) -> TripStep {
        guard let index = legs.firstIndex(where: { now < $0.end }) else { return .arrived }
        return step(ofLeg: index, isWaiting: now < legs[index].start)
    }

    func step(ofLeg index: Int, isWaiting: Bool) -> TripStep {
        switch legs[index] {
        case .walk(let walk):
            .walk(walk, next: legs[index...].lazy.compactMap(\.ride).first)
        case .ride(let ride):
            isWaiting ? .wait(ride) : .ride(ride)
        }
    }

    /// Whether the trip is over by the clock alone.
    public func isOver(at now: Date) -> Bool {
        now.timeIntervalSince(end) > TripRules.endsAfter
    }
}
