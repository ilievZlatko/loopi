import Foundation

/// How a trip went.
public struct TripSummary: Hashable, Sendable {
    /// From when the rider set off until they were there.
    public let seconds: TimeInterval
    /// How much earlier than planned, in whole minutes. Never below none.
    public let minutesEarly: Int
    public let minutesLate: Int
    public let rideMetres: Double
    public let walkMetres: Double

    /// - Parameter journey: As it was planned.
    public init(_ journey: Journey, arrivedAt: Date) {
        seconds = max(0, arrivedAt.timeIntervalSince(journey.start))
        let early = journey.end.timeIntervalSince(arrivedAt) / 60
        minutesEarly = max(0, Int(early.rounded(.down)))
        minutesLate = max(0, Int((-early).rounded(.down)))
        rideMetres = journey.rides.reduce(0) { $0 + $1.metres }
        walkMetres = journey.walkMetres
    }

    public var metres: Double { rideMetres + walkMetres }
}
