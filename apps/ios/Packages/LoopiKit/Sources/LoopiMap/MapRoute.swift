import LoopiCore

/// A way on the map, with its stops: of a line, or of the rider's journey.
public struct MapRoute: Equatable, Sendable {
    /// A stop with a full marker and words under it.
    struct NamedStop: Equatable {
        let stop: Stop
        let name: String
    }

    /// The number of a line on its way.
    struct Number: Equatable {
        let line: String
        let place: Coordinate
    }

    let rides: [RoutePath]
    let walks: [RoutePath]
    let named: [NamedStop]
    /// The other stops.
    let dots: [Stop]
    let numbers: [Number]
    /// Where the journey starts, unless that is where the rider stands: they
    /// have a marker of their own.
    let start: Coordinate?
    let end: Coordinate?

    /// The way of a line.
    /// - Parameters:
    ///   - boarding: where the rider gets on, if we know.
    ///   - boardingName: what stands under that stop, such as "Your stop".
    public init(path: RoutePath, stops: [Stop], boarding: Stop?, boardingName: String) {
        var named: [NamedStop] = []
        if let boarding { named.append(NamedStop(stop: boarding, name: boardingName)) }
        if let last = stops.last, last.id != boarding?.id {
            named.append(NamedStop(stop: last, name: last.name))
        }
        self.named = named
        let full = Set(named.map(\.stop.id))
        dots = stops.filter { !full.contains($0.id) }
        rides = [path]
        walks = []
        numbers = []
        start = nil
        end = nil
    }

    /// The way of a journey.
    /// - Parameter startsAtRider: Whether it starts where the rider is.
    public init(_ journey: Journey, startsAtRider: Bool) {
        let rides = journey.rides
        self.rides = rides.map(\.path)
        walks = journey.legs.filter { $0.ride == nil }.map(\.path)
        var named: [NamedStop] = []
        // A stop to change at has one name for both its poles.
        for stop in rides.flatMap({ [$0.from, $0.to] }) where named.last?.stop != stop {
            named.append(
                NamedStop(stop: stop, name: named.last?.stop.name == stop.name ? "" : stop.name))
        }
        self.named = named
        dots = rides.flatMap(\.between)
        numbers = rides.map { Number(line: $0.line, place: $0.path.place(at: $0.path.length / 2)) }
        start = startsAtRider ? nil : journey.legs.first?.path.points.first
        end = journey.legs.last?.path.points.last
    }

    /// Everything that has to be on the screen to see all of it.
    public var points: [Coordinate] { (rides + walks).flatMap(\.points) }

    var stops: [Stop] { named.map(\.stop) + dots }
}
