import Foundation

/// What we heard last about one ride of a running trip.
public struct RideNews: Hashable, Sendable {
    /// When it leaves, or left, the rider's stop.
    public let start: Date?
    /// When it is where they get off.
    public let end: Date?
    /// When it is at the stops ahead of it.
    public let times: [Stop.ID: Date]
    public let certainty: Certainty
    /// When the vehicle was heard from, else when the API answered.
    public let at: Date
    /// Where it is, if we know.
    public let vehicle: Vehicle?
    /// The vehicle to ask about next time.
    public let vehicleID: Vehicle.ID?

    init(
        start: Date?, end: Date? = nil, times: [Stop.ID: Date] = [:], certainty: Certainty,
        at: Date, vehicle: Vehicle? = nil, vehicleID: Vehicle.ID? = nil
    ) {
        self.start = start
        self.end = end
        self.times = times
        self.certainty = certainty
        self.at = at
        self.vehicle = vehicle
        self.vehicleID = vehicleID
    }

    /// From the list of what leaves the rider's stop. `nil` when the ride isn't in it.
    public init?(of ride: JourneyRide, in answer: StopDepartures) {
        guard let departure = answer.departures.first(where: { $0.tripID == ride.tripID }) else {
            return nil
        }
        self.init(
            start: departure.time, certainty: departure.certainty,
            at: departure.seenAt ?? answer.at, vehicleID: departure.vehicleID)
    }

    /// From the vehicle and its stops ahead. `nil` when it doesn't make the ride:
    /// it is still on the trip before, or has passed the rider's last stop.
    public init?(of ride: JourneyRide, on latest: VehicleRide) {
        guard latest.vehicle.tripID == ride.tripID,
            let end = latest.calls.last(where: { $0.stop.id == ride.to.id })
        else { return nil }
        self.init(
            start: latest.calls.first { $0.stop.id == ride.from.id }?.time, end: end.time,
            times: Dictionary(
                latest.calls.map { ($0.stop.id, $0.time) }, uniquingKeysWith: { first, _ in first }),
            certainty: end.certainty, at: latest.vehicle.seenAt, vehicle: latest.vehicle,
            vehicleID: latest.vehicle.id)
    }

    /// The same, with when the vehicle left the rider's stop: only older news
    /// still knows that.
    func following(_ old: RideNews?) -> RideNews {
        guard start == nil, let left = old?.start else { return self }
        return RideNews(
            start: min(left, at), end: end, times: times, certainty: certainty, at: at,
            vehicle: vehicle, vehicleID: vehicleID)
    }
}

extension JourneyRide {
    /// The ride as the news has it. Old news falls back to the timetable. What has
    /// happened stays: a vehicle that left late doesn't arrive on time by itself.
    func with(_ news: RideNews, at now: Date) -> JourneyRide {
        if news.at.isFresh(at: now) {
            let delay =
                news.end.map { $0.timeIntervalSince(scheduledEnd) }
                ?? news.start.map { $0.timeIntervalSince(scheduledStart) } ?? 0
            // A stop that isn't ahead of the vehicle any more is behind it.
            let start = news.start ?? min(scheduledStart + delay, news.at)
            return with(
                start: start, end: max(news.end ?? scheduledEnd + delay, start),
                certainty: news.certainty, seenAt: news.at, vehicleID: news.vehicleID)
        }
        if news.certainty != .scheduled, let start = news.start, start <= news.at {
            return with(
                start: start, end: start + scheduledEnd.timeIntervalSince(scheduledStart),
                certainty: .estimated)
        }
        return with(start: scheduledStart, end: scheduledEnd, certainty: .scheduled)
    }

    /// Its times as the rider's own place on the way shows them.
    /// - Parameter share: How much of it is done, from 0 to 1.
    func with(share: Double, at now: Date) -> JourneyRide {
        let seconds = scheduledEnd.timeIntervalSince(scheduledStart)
        return with(
            start: now - seconds * share, end: now + seconds * (1 - share),
            certainty: .estimated)
    }
}
