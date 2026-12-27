import Foundation

/// A running trip in a few words and numbers: for the Dynamic Island, the Lock
/// Screen and the card above the menu. The words themselves belong to whoever
/// shows it. It never holds where the rider is.
public struct TripGlance: Codable, Hashable, Sendable {
    public enum Kind: String, Codable, Sendable {
        /// The trip starts later.
        case leave
        case walk
        /// At the stop, until the vehicle comes.
        case wait
        case ride
        /// The next stop is theirs.
        case getOffNext
        case arrived
    }

    public let kind: Kind
    /// The number of the line that the step is about, and what it runs with.
    public let line: String?
    public let mode: VehicleMode
    /// Where the step leads: the stop to walk to, to wait at or to get off at.
    /// `nil` for the end of the trip.
    public let place: String?
    /// The end of the trip.
    public let destination: String
    /// When the step is over.
    public let until: Date
    /// How many whole minutes are left of it.
    public let minutes: Int
    /// The next stop on a ride.
    public let nextStop: String?
    public let nextStopMinutes: Int?
    /// How many stops are ahead, with the last one.
    public let stopsLeft: Int
    /// When the vehicle of the step leaves.
    public let leaves: Date?
    /// Whether it has gone without the rider, who is still on the way to it.
    public let hasLeft: Bool
    /// When the rider is there.
    public let end: Date
    /// How much of the ride is done, from 0 to 1. In steps, so that a small move
    /// is no change.
    public let progress: Double
    /// How we know the times.
    public let certainty: Certainty
    public let minutesLate: Int
    /// When we last heard from the vehicle.
    public let heardAt: Date?
    /// Of the city.
    public let timeZone: String

    /// Whether only the place of the vehicle in the bar has changed.
    public func isSame(as other: TripGlance) -> Bool {
        kind == other.kind && line == other.line && place == other.place
            && minutes == other.minutes && nextStop == other.nextStop
            && nextStopMinutes == other.nextStopMinutes && certainty == other.certainty
            && minutesLate == other.minutesLate && hasLeft == other.hasLeft
            && abs(end.timeIntervalSince(other.end)) < 30
    }

    /// - Parameter isNext: Whether the rider was told to get off, and hasn't said
    ///   that they know.
    public init(_ moment: TripMoment, to destination: String, in city: City, isNext: Bool) {
        let ride = moment.step.ride
        let now = moment.at
        func minutes(until time: Date) -> Int {
            // The minutes that are left, as on every other screen: 0 is now.
            max(0, Int((time.timeIntervalSince(now) / 60).rounded(.down)))
        }
        switch moment.step {
        case .leave:
            kind = .leave
            place = moment.journey.rides.first?.from.name
        case .walk(_, let next):
            kind = .walk
            place = next?.from.name
        case .wait(let ride):
            kind = .wait
            place = ride.from.name
        case .ride(let ride):
            kind = isNext ? .getOffNext : .ride
            place = ride.to.name
        case .arrived:
            kind = .arrived
            place = nil
        }
        let shown = ride ?? moment.journey.rides.first { $0.start > now }
        line = shown?.line
        mode = shown?.mode ?? .other
        self.destination = destination
        until = moment.step.end ?? now
        self.minutes = minutes(until: until)
        nextStop = moment.stopsAhead.first?.stop.name
        nextStopMinutes = moment.stopsAhead.first.map { minutes(until: $0.time) }
        stopsLeft = moment.stopsAhead.count
        leaves = shown?.start
        hasLeft = kind == .walk && ride.map { $0.start <= now } ?? false
        end = moment.step == .arrived ? now : moment.journey.end
        progress = (moment.progress * 100).rounded() / 100
        certainty = shown?.certainty ?? .scheduled
        minutesLate = shown?.minutesLate ?? 0
        heardAt = certainty == .live ? nil : moment.heardAt
        timeZone = city.timeZone
    }
}
