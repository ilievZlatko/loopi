import Foundation

/// A part of a journey's time, for drawing it as a bar.
public struct JourneyPart: Hashable, Sendable {
    public enum Kind: Hashable, Sendable {
        case walk
        /// At a stop, for the next vehicle.
        case wait
        case ride(JourneyRide)
    }

    public let kind: Kind
    public let seconds: TimeInterval
}

extension Journey {
    /// All its time from start to end, in order.
    public var parts: [JourneyPart] {
        var parts: [JourneyPart] = []
        var last = start
        for leg in legs {
            let wait = leg.start.timeIntervalSince(last)
            if wait > 0 { parts.append(JourneyPart(kind: .wait, seconds: wait)) }
            let kind: JourneyPart.Kind = leg.ride.map { .ride($0) } ?? .walk
            parts.append(
                JourneyPart(kind: kind, seconds: max(0, leg.end.timeIntervalSince(leg.start))))
            last = leg.end
        }
        return parts
    }
}
