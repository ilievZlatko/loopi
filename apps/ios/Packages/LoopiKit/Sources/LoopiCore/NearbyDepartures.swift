import Foundation

/// What leaves the stops around a point.
public struct NearbyDepartures: Hashable, Codable, Sendable {
    /// The city the point is in.
    public let cityID: City.ID
    /// The moment the lists are for.
    public let at: Date
    /// Whether any time comes from an earlier week, because the timetable has ended.
    public let isFromEndedTimetable: Bool
    /// The nearest first.
    public let stops: [NearbyStop]

    public init(cityID: City.ID, at: Date, isFromEndedTimetable: Bool, stops: [NearbyStop]) {
        self.cityID = cityID
        self.at = at
        self.isFromEndedTimetable = isFromEndedTimetable
        self.stops = stops
    }

    /// Whether any time comes from a vehicle.
    public var hasLiveTimes: Bool {
        stops.contains { $0.departures.contains { $0.certainty != .scheduled } }
    }

    /// As we know it now: without what has left, and without live times that are too old.
    public func current(at now: Date) -> NearbyDepartures {
        NearbyDepartures(
            cityID: cityID, at: at, isFromEndedTimetable: isFromEndedTimetable,
            stops: stops.map { nearby in
                NearbyStop(
                    stop: nearby.stop, metres: nearby.metres,
                    departures: nearby.departures
                        .map { $0.settled(at: now, answeredAt: at) }
                        .filter { $0.minutesLeft(at: now) > -Self.leavingFor }
                        .sorted { $0.time < $1.time })
            })
    }

    /// Whether everything we knew about a stop has left. What comes next is then
    /// unknown, which isn't the same as nothing.
    public func hasRunOut(at stop: Stop.ID, now: Date) -> Bool {
        guard let known = stops.first(where: { $0.id == stop }), !known.departures.isEmpty else {
            return false
        }
        return current(at: now).stops.first { $0.id == stop }?.departures.isEmpty ?? true
    }

    /// The stop to show: the rider's choice while it is still near. Else the
    /// nearest one where something leaves soon, or at least within the hour, if
    /// it isn't much farther than the very nearest.
    public func stop(chosen: Stop.ID?, at now: Date) -> NearbyStop? {
        if let choice = stops.first(where: { $0.id == chosen }) { return choice }
        guard let nearest = stops.first else { return nil }
        let close = stops.prefix { $0.metres <= nearest.metres + Self.fewSteps }
        for minutes in [Self.soon, RoadScale.longest] {
            if let stop = close.first(where: { $0.leaves(within: minutes, at: now) }) {
                return stop
            }
        }
        return nearest
    }

    /// In minutes.
    private static let soon = 15.0
    /// How much farther a better stop may be, in metres.
    private static let fewSteps = 250.0
    /// How long a vehicle still counts as leaving, in minutes.
    private static let leavingFor = 0.5
}
