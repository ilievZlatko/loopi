import LoopiCore

/// The way of a line on the map, with its stops.
public struct MapRoute: Equatable, Sendable {
    let path: RoutePath
    /// In order.
    let stops: [Stop]
    let boarding: Stop?
    let boardingName: String

    /// - Parameters:
    ///   - boarding: where the rider gets on, if we know.
    ///   - boardingName: what stands under that stop, such as "Your stop".
    public init(path: RoutePath, stops: [Stop], boarding: Stop?, boardingName: String) {
        self.path = path
        self.stops = stops
        self.boarding = boarding
        self.boardingName = boardingName
    }

    /// The stops with a full marker and a name; the others are dots.
    var named: [(stop: Stop, name: String)] {
        var named: [(stop: Stop, name: String)] = []
        if let boarding { named.append((boarding, boardingName)) }
        if let last = stops.last, last.id != boarding?.id { named.append((last, last.name)) }
        return named
    }

    var dots: [Stop] {
        let named = Set(named.map(\.stop.id))
        return stops.filter { !named.contains($0.id) }
    }
}
