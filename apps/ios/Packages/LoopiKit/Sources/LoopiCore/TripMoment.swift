import Foundation

/// All that is true about a running trip at one moment.
public struct TripMoment: Hashable, Sendable {
    /// How we know where on the way the rider is.
    public enum Source: Hashable, Sendable {
        /// From the phone.
        case rider
        /// From the vehicle they are in.
        case vehicle
        /// Only from the times.
        case clock
    }

    /// A stop on the ride that is still to come.
    public struct StopAhead: Identifiable, Hashable, Sendable {
        public let stop: Stop
        public let time: Date
        /// Where it is on the ride, from 0 to 1.
        public let place: Double

        public var id: Stop.ID { stop.id }
    }

    public let at: Date
    /// With the times as we know them now.
    public let journey: Journey
    public private(set) var step: TripStep
    /// Which leg the step is about.
    public let leg: Int
    public let source: Source
    /// In metres from the start.
    public let distance: Double
    /// How much of the ride is done, from 0 to 1.
    public let progress: Double
    /// Only on a ride. The last one is where the rider gets off.
    public let stopsAhead: [StopAhead]
    /// The vehicle of the step, when it says where it is.
    public let vehicle: Vehicle?
    /// When we last heard from it. Older than live, it stays as a hint of since when.
    public let heardAt: Date?
    /// The ride that leaves before the rider can be there.
    public let missedChange: JourneyRide?
    /// Whether the vehicle has left and we can't tell if the rider is in it.
    public let asksAboutBoarding: Bool
    /// How far from the route the rider is. `nil` without a good position.
    public let metresOff: Double?

    /// Whether the rider is on a ride whose place we know from the vehicle or the phone.
    public var isPlaceKnown: Bool { source != .clock }

    /// The trip is over, whatever the step was.
    public mutating func arrive() { step = .arrived }
}
