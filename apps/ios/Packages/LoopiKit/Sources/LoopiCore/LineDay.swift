import Foundation

/// A line and how it runs on one day.
public struct LineDay: Hashable, Codable, Sendable {
    public let line: Line
    /// Whether the times come from an earlier week, because the timetable has ended.
    public let isFromEndedTimetable: Bool
    /// One or two: a line that loops has one.
    public let directions: [LineDirection]
    /// When we asked.
    public let askedAt: Date

    public init(
        line: Line, isFromEndedTimetable: Bool, directions: [LineDirection], askedAt: Date
    ) {
        self.line = line
        self.isFromEndedTimetable = isFromEndedTimetable
        self.directions = directions
        self.askedAt = askedAt
    }

    /// The way the rider asked for, else the first.
    public func direction(_ id: Int?) -> LineDirection? {
        directions.first { $0.id == id } ?? directions.first
    }

    /// The ids that the line uses for a pole. In Sofia one can have several.
    public func poleIDs(of stop: Stop) -> [Stop.ID] {
        directions.flatMap(\.stops).map(\.stop)
            .filter { $0.name == stop.name && $0.location.metres(to: stop.location) < 10 }
            .map(\.id)
    }

    /// The way that a vehicle leaving the rider's stop goes.
    /// - Parameter pole: Every id of that stop.
    public func direction(of departure: Departure, at pole: [Stop.ID]) -> LineDirection? {
        let passing = directions.filter { way in
            way.stops.contains { pole.contains($0.stop.id) }
        }
        return passing.first { way in
            way.stops.contains { stop in
                stop.next.contains { $0.tripID == departure.tripID }
            }
        } ?? passing.first { $0.destination == departure.destination } ?? passing.first
    }

    /// Whether the line still has a next time anywhere. Hours after the answer
    /// it has none left.
    public func hasNext(at now: Date, on direction: LineDirection) -> Bool {
        direction.stops.contains { !$0.next(at: now, askedAt: askedAt).isEmpty }
    }

    /// The other way, if the line has one.
    public func opposite(of id: Int) -> LineDirection? {
        directions.first { $0.id != id }
    }
}

/// One way that a line runs.
public struct LineDirection: Identifiable, Hashable, Codable, Sendable {
    public let id: Int
    /// The last stop.
    public let destination: String
    /// Of the main route, in order. Short turns use some of them.
    public let stops: [LineStop]
    /// The streets it drives through.
    public let route: RoutePath
    /// Whether anything runs that day.
    public let runs: Bool

    public init(
        id: Int, destination: String, stops: [LineStop], route: RoutePath, runs: Bool
    ) {
        self.id = id
        self.destination = destination
        self.stops = stops
        self.route = route
        self.runs = runs
    }

    /// The stop of this way that is nearest to a place, within a short walk.
    public func stop(near place: Coordinate) -> LineStop? {
        stops.dropLast().map(\.stop).nearest(to: place).flatMap { near in
            stops.first { $0.stop == near }
        }
    }
}

/// A stop of a line, and when the line is there.
public struct LineStop: Hashable, Codable, Sendable {
    /// One time there.
    public struct Time: Hashable, Codable, Sendable {
        public let tripID: String
        public let time: Date
        public let scheduledTime: Date
        public let certainty: Certainty

        public init(tripID: String, time: Date, scheduledTime: Date, certainty: Certainty) {
            self.tripID = tripID
            self.time = time
            self.scheduledTime = scheduledTime
            self.certainty = certainty
        }
    }

    public let stop: Stop
    /// The day's first and last time here.
    public let first: Date?
    public let last: Date?
    /// The next times, the soonest first. Only for today.
    public let next: [Time]

    public init(stop: Stop, first: Date?, last: Date?, next: [Time]) {
        self.stop = stop
        self.first = first
        self.last = last
        self.next = next
    }

    /// The next times as we know them now: without what has left, and without
    /// news that is too old.
    public func next(at now: Date, askedAt: Date) -> [Time] {
        next.map { time in
            guard time.certainty != .scheduled, !askedAt.isFresh(at: now) else { return time }
            return Time(
                tripID: time.tripID, time: time.scheduledTime, scheduledTime: time.scheduledTime,
                certainty: .scheduled)
        }
        .filter { $0.time.timeIntervalSince(now) > -30 }
        .sorted { $0.time < $1.time }
    }
}

extension [Stop] {
    /// Farther than this it isn't the rider's stop any more, in metres.
    private static var shortWalk: Double { 1000 }

    func nearest(to place: Coordinate) -> Stop? {
        self.map { ($0, place.metres(to: $0.location)) }
            .filter { $0.1 <= Self.shortWalk }
            .min { $0.1 < $1.1 }?.0
    }
}
