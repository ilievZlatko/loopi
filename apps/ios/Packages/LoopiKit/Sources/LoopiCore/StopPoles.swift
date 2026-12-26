/// A city's stops, with one for each pole on the street. Sofia gives a pole an id
/// for every kind of vehicle that stops there.
public struct StopPoles: Hashable, Sendable {
    /// One for each pole.
    public let stops: [Stop]
    /// The other ids of a pole, by the id of its stop in `stops`.
    private let others: [Stop.ID: [Stop.ID]]

    private struct Place: Hashable {
        let name: String
        let location: Coordinate
    }

    public init(_ all: [Stop] = []) {
        var firsts: [Place: Stop.ID] = [:]
        var stops: [Stop] = []
        var others: [Stop.ID: [Stop.ID]] = [:]
        for stop in all {
            let place = Place(name: stop.name, location: stop.location)
            if let first = firsts[place] {
                others[first, default: []].append(stop.id)
            } else {
                firsts[place] = stop.id
                stops.append(stop)
            }
        }
        self.stops = stops
        self.others = others
    }

    /// Every id of the pole that `stop` stands for.
    public func ids(of stop: Stop.ID) -> [Stop.ID] {
        [stop] + (others[stop] ?? [])
    }
}
