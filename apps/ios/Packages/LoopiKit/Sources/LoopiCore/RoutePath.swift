/// The streets a line drives through, from its first stop to its last.
public struct RoutePath: Hashable, Codable, Sendable {
    public let points: [Coordinate]
    /// How far each point is from the start, in metres.
    let lengths: [Double]

    public init(_ points: some Sequence<Coordinate>) {
        let points = Array(points)
        self.points = points
        var lengths: [Double] = []
        for (index, point) in points.enumerated() {
            lengths.append(
                index == 0 ? 0 : lengths[index - 1] + points[index - 1].metres(to: point))
        }
        self.lengths = lengths
    }

    /// From an encoded polyline with five decimals. `nil` when it can't be read.
    public init?(polyline: String) {
        var points: [Coordinate] = []
        var latitude = 0
        var longitude = 0
        var bytes = polyline.utf8.makeIterator()
        func number() -> Int? {
            var result = 0
            var shift = 0
            while let byte = bytes.next() {
                guard byte >= 63, shift < 60 else { return nil }
                let value = Int(byte) - 63
                result |= (value & 0x1F) << shift
                shift += 5
                if value < 0x20 { return result & 1 == 1 ? ~(result >> 1) : result >> 1 }
            }
            return nil
        }
        while let north = number() {
            guard let east = number() else { return nil }
            latitude += north
            longitude += east
            points.append(
                Coordinate(latitude: Double(latitude) / 1e5, longitude: Double(longitude) / 1e5))
        }
        guard points.count > 1 else { return nil }
        self.init(points)
    }

    public var length: Double { lengths.last ?? 0 }

    /// The point of the route that is nearest to a place, in metres.
    public struct Nearest: Hashable, Sendable {
        /// How far the place is from it.
        public let away: Double
        /// How far it is from the route's start.
        public let along: Double
    }

    /// Where a place is nearest to the route. The same street can be on it twice:
    /// `after` and `before` say between which places to look. `nil` when there is
    /// nothing between them.
    public func nearest(
        to place: Coordinate, after: Double = 0, before: Double = .infinity
    ) -> Nearest? {
        var best: Nearest?
        for index in points.indices.dropFirst()
        where lengths[index] >= after && lengths[index - 1] <= before {
            let start = points[index - 1]
            let end = points[index]
            let step = lengths[index] - lengths[index - 1]
            let nearest = lengths[index - 1] + Self.share(of: place, from: start, to: end) * step
            let along = min(max(nearest, after), before)
            let share = step > 0 ? (along - lengths[index - 1]) / step : 0
            let away = place.metres(to: self.place(from: start, to: end, share: share))
            // The first time it comes by: the same street later isn't nearer.
            if best.map({ away < $0.away - 25 || (away < $0.away && along - $0.along < 200) })
                ?? true
            {
                best = Nearest(away: away, along: along)
            }
        }
        return best
    }

    /// How far along the route a place is, in metres.
    public func distance(
        to place: Coordinate, after: Double = 0, before: Double = .infinity
    ) -> Double {
        nearest(to: place, after: after, before: before)?.along ?? min(max(0, after), before)
    }

    /// How far along the route its stops are, given in their order.
    public func distances(to stops: [Stop]) -> [Double] {
        var last = 0.0
        return stops.map { stop in
            last = distance(to: stop.location, after: last)
            return last
        }
    }

    /// The place so many metres from the start.
    public func place(at metres: Double) -> Coordinate {
        guard let first = points.first, let last = points.last else {
            return Coordinate(latitude: 0, longitude: 0)
        }
        guard let next = lengths.firstIndex(where: { $0 >= metres }) else { return last }
        guard next > 0 else { return first }
        let step = lengths[next] - lengths[next - 1]
        return place(
            from: points[next - 1], to: points[next],
            share: step > 0 ? (metres - lengths[next - 1]) / step : 0)
    }

    private func place(from start: Coordinate, to end: Coordinate, share: Double) -> Coordinate {
        Coordinate(
            latitude: start.latitude + (end.latitude - start.latitude) * share,
            longitude: start.longitude + (end.longitude - start.longitude) * share)
    }

    /// Where between two points a place is nearest, from 0 to 1.
    private static func share(of place: Coordinate, from start: Coordinate, to end: Coordinate)
        -> Double
    {
        let whole = start.metres(to: end)
        guard whole > 0 else { return 0 }
        let toStart = place.metres(to: start)
        let toEnd = place.metres(to: end)
        let along = (toStart * toStart - toEnd * toEnd + whole * whole) / (2 * whole)
        return min(max(along / whole, 0), 1)
    }
}
