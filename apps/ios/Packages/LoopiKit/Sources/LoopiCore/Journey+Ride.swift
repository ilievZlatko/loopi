import Foundation

extension Journey {
    /// One ride on a vehicle that the rider catches, from their stop to where they
    /// get off. `nil` when the line's way doesn't go from the one to the other.
    /// - Parameters:
    ///   - departure: The vehicle as it leaves the rider's stop.
    ///   - pole: Every id of that stop.
    ///   - ride: The stops ahead of the vehicle, when it is live.
    public init?(
        catching departure: Departure, at pole: [Stop.ID], to end: Stop.ID,
        on direction: LineDirection, following ride: VehicleRide?
    ) {
        let stops = direction.stops
        guard let first = stops.firstIndex(where: { pole.contains($0.stop.id) }),
            let last = stops[first...].dropFirst().firstIndex(where: { $0.stop.id == end })
        else { return nil }
        let places = direction.route.distances(to: stops.map(\.stop))
        let path = direction.route.part(from: places[first], to: places[last])

        let call = ride.flatMap { latest in
            latest.vehicle.tripID == departure.tripID
                ? latest.calls.last { $0.stop.id == end } : nil
        }
        let time = stops[last].next.first { $0.tripID == departure.tripID }
        // By the usual speed in a city, when nobody says when it is there.
        let guess = departure.scheduledTime + max(60, path.length / Self.citySpeed)
        let scheduledEnd = call?.scheduledTime ?? time?.scheduledTime ?? guess
        let delay = departure.time.timeIntervalSince(departure.scheduledTime)
        self.init(
            legs: [
                .ride(
                    JourneyRide(
                        tripID: departure.tripID, lineID: departure.lineID, line: departure.line,
                        mode: departure.mode, destination: departure.destination,
                        from: stops[first].stop, to: stops[last].stop,
                        between: stops[(first + 1)..<last].map(\.stop), start: departure.time,
                        end: max(
                            call?.time ?? time?.time ?? scheduledEnd + delay, departure.time + 30),
                        scheduledStart: departure.scheduledTime, scheduledEnd: scheduledEnd,
                        certainty: departure.certainty, seenAt: departure.seenAt,
                        vehicleID: departure.vehicleID, metres: path.length, path: path))
            ], isBest: true)
    }

    /// With its stops, in metres a second.
    private static let citySpeed = 5.0
}

extension LineDirection {
    /// The stops after the rider's, where they can get off.
    public func stops(after pole: [Stop.ID]) -> [Stop] {
        guard let first = stops.firstIndex(where: { pole.contains($0.stop.id) }) else { return [] }
        return stops[first...].dropFirst().map(\.stop)
    }
}

extension RoutePath {
    /// The way between two places on it, in metres from its start.
    public func part(from start: Double, to end: Double) -> RoutePath {
        let inside = zip(points, lengths).filter { $0.1 > start && $0.1 < end }.map(\.0)
        return RoutePath([place(at: start)] + inside + [place(at: end)])
    }
}
