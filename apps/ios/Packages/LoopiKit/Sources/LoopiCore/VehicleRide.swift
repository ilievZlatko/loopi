import Foundation

/// A live vehicle and the stops ahead of it.
public struct VehicleRide: Hashable, Sendable {
    public struct Call: Hashable, Sendable {
        public let stop: Stop
        public let time: Date
        public let scheduledTime: Date
        public let certainty: Certainty

        public init(stop: Stop, time: Date, scheduledTime: Date, certainty: Certainty) {
            self.stop = stop
            self.time = time
            self.scheduledTime = scheduledTime
            self.certainty = certainty
        }

        /// How many minutes are left, with fractions.
        public func minutesLeft(at now: Date) -> Double {
            time.timeIntervalSince(now) / 60
        }

        /// How late it is, in whole minutes. The timetable's own time is never late.
        public var minutesLate: Int {
            certainty == .scheduled ? 0 : time.minutesLate(for: scheduledTime)
        }
    }

    public let vehicle: Vehicle
    /// The next one first.
    public let calls: [Call]

    public init(vehicle: Vehicle, calls: [Call]) {
        self.vehicle = vehicle
        self.calls = calls
    }

    /// Where the rider gets on: the stop they came from, else the nearest one
    /// ahead. `nil` when none is near.
    /// - Parameter pole: every id of the stop they came from.
    public func boarding(at pole: [Stop.ID], near place: Coordinate?) -> Call? {
        if let call = calls.first(where: { pole.contains($0.stop.id) }) { return call }
        guard pole.isEmpty, let place else { return nil }
        let near = calls.dropLast().map(\.stop).nearest(to: place)
        return calls.first { $0.stop == near }
    }

    /// How much of the way from the line's first stop to `stop` is done, from 0 to
    /// 1. `nil` when the vehicle runs another way than the line's main route.
    public func progress(to stop: Stop.ID, on direction: LineDirection) -> Double? {
        let ids = direction.stops.map(\.stop.id)
        guard let next = calls.first?.stop.id, let nextIndex = ids.lastIndex(of: next),
            let index = ids[nextIndex...].firstIndex(of: stop)
        else { return nil }
        let places = direction.route.distances(to: direction.stops.map(\.stop))
        guard places[index] > 0 else { return nil }
        let here = direction.route.distance(
            to: vehicle.location, after: nextIndex > 0 ? places[nextIndex - 1] : 0,
            before: places[nextIndex])
        return min(max(here / places[index], 0), 1)
    }
}
