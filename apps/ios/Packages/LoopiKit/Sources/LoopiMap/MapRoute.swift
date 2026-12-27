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
    /// Where a journey starts on foot, unless that is where the rider stands: they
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
    /// - Parameters:
    ///   - startsAtRider: Whether it starts where the rider is.
    ///   - notes: What stands under the name of a stop, such as "Get off 9:02".
    public init(_ journey: Journey, startsAtRider: Bool, notes: [Stop.ID: String] = [:]) {
        let rides = journey.rides
        self.rides = rides.map(\.path)
        walks = journey.legs.filter { $0.ride == nil }.map(\.path)
        var named: [NamedStop] = []
        // A stop to change at has one name for both its poles.
        for stop in rides.flatMap({ [$0.from, $0.to] }) where named.last?.stop != stop {
            let name = named.last?.stop.name == stop.name ? "" : stop.name
            named.append(
                NamedStop(
                    stop: stop,
                    name: [name, notes[stop.id] ?? ""].filter { !$0.isEmpty }
                        .joined(separator: "\n")))
        }
        self.named = named
        dots = rides.flatMap(\.between)
        numbers = rides.map { Number(line: $0.line, place: $0.path.place(at: $0.path.length / 2)) }
        // Where a ride starts or ends stands its stop.
        let first = journey.legs.first.flatMap { $0.ride == nil ? $0.path : nil }
        let last = journey.legs.last.flatMap { $0.ride == nil ? $0.path : nil }
        // A walk to the platform only starts at the stop.
        let isAtStop = first?.points.first.map { place in
            rides.first.map { $0.from.location.metres(to: place) < 50 } ?? false
        }
        start = startsAtRider || isAtStop == true ? nil : first?.points.first
        end = last?.points.last
    }

    /// Everything that has to be on the screen to see all of it.
    public var points: [Coordinate] { (rides + walks).flatMap(\.points) }

    var stops: [Stop] { named.map(\.stop) + dots }
}
