import Foundation

/// One part of a journey.
public enum JourneyLeg: Hashable, Codable, Sendable {
    case walk(JourneyWalk)
    case ride(JourneyRide)

    public var start: Date {
        switch self {
        case .walk(let walk): walk.start
        case .ride(let ride): ride.start
        }
    }

    public var end: Date {
        switch self {
        case .walk(let walk): walk.end
        case .ride(let ride): ride.end
        }
    }

    public var path: RoutePath {
        switch self {
        case .walk(let walk): walk.path
        case .ride(let ride): ride.path
        }
    }

    public var ride: JourneyRide? {
        if case .ride(let ride) = self { ride } else { nil }
    }
}
