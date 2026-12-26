/// A city's stops, with one for each pole on the street. Sofia gives a pole an id
/// for every kind of vehicle that stops there.
public struct StopPoles: Hashable, Sendable {
    /// One for each pole.
    public let stops: [Stop]
    /// The other ids of a pole, by the id of its stop in `stops`.
    private let others: [Stop.ID: [Stop.ID]]
    /// The place in `stops` of every id.
    private let places: [Stop.ID: Int]

    private struct Place: Hashable {
        let name: String
        let location: Coordinate
    }

    public init(_ all: [Stop] = []) {
        var firsts: [Place: Stop.ID] = [:]
        var stops: [Stop] = []
        var others: [Stop.ID: [Stop.ID]] = [:]
        var places: [Stop.ID: Int] = [:]
        for stop in all {
            let place = Place(name: stop.name, location: stop.location)
            if let first = firsts[place] {
                others[first, default: []].append(stop.id)
                places[stop.id] = places[first]
            } else {
                firsts[place] = stop.id
                places[stop.id] = stops.count
                stops.append(stop)
            }
        }
        self.stops = stops
        self.others = others
        self.places = places
    }

    /// The stop that stands for a pole, by any of the pole's ids.
    public func stop(_ id: Stop.ID) -> Stop? {
        places[id].map { stops[$0] }
    }

    /// Every id of a pole, by any of them.
    public func ids(of id: Stop.ID) -> [Stop.ID] {
        let first = stop(id)?.id ?? id
        return [first] + (others[first] ?? [])
    }
}
