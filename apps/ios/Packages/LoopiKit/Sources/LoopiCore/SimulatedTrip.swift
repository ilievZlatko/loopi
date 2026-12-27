import Foundation

/// A trip that is only played, for trying Loopi at a desk: a clock that runs
/// faster, and a rider who is always where the timetable has them.
public struct SimulatedTrip: Hashable, Sendable {
    public static let speeds = [1.0, 5, 20]

    public private(set) var speed: Double
    /// The trip's time at a moment of the real clock. Changing the speed doesn't
    /// make it jump.
    private var real: Date
    private var trip: Date

    /// Begins shortly before the trip does.
    public init(_ journey: Journey, speed: Double, at now: Date) {
        self.speed = speed
        real = now
        trip = journey.start - 30
    }

    /// The trip's time.
    public func time(at now: Date) -> Date {
        trip + now.timeIntervalSince(real) * speed
    }

    public mutating func change(speed: Double, at now: Date) {
        trip = time(at: now)
        real = now
        self.speed = speed
    }

    /// Where the rider would be.
    public func fix(on journey: Journey, at now: Date) -> RiderFix? {
        let time = time(at: now)
        let path = TripPath(journey)
        return path.place(at: path.distance(at: time)).map {
            RiderFix(place: $0, accuracy: 5, at: time)
        }
    }
}
