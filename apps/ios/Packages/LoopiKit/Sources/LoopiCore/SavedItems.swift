/// The lines, stops, places and trips the rider saved, in every city. The oldest first.
public struct SavedItems: Equatable, Codable, Sendable {
    public private(set) var lines: [Line] = []
    public private(set) var stops: [SavedStop] = []
    public private(set) var places: [SavedPlace] = []
    /// Only on this phone: they aren't part of the account.
    public private(set) var trips: [SavedTrip] = []

    public init() {}

    public init(from decoder: any Decoder) throws {
        let values = try decoder.container(keyedBy: CodingKeys.self)
        lines = try values.decode([Line].self, forKey: .lines)
        stops = try values.decode([SavedStop].self, forKey: .stops)
        places = try values.decode([SavedPlace].self, forKey: .places)
        // An older version of the app didn't write any.
        trips = try values.decodeIfPresent([SavedTrip].self, forKey: .trips) ?? []
    }

    // MARK: What is there

    public func contains(line id: Line.ID) -> Bool {
        lines.contains { $0.id == id }
    }

    /// Whether a pole is saved, under any of its ids.
    public func contains(stop ids: [Stop.ID]) -> Bool {
        stops.contains { $0.isAt(ids) }
    }

    public func lines(in city: City.ID) -> [Line] {
        lines.filter { City.id(of: $0.id) == city }
    }

    public func stops(in city: City.ID) -> [SavedStop] {
        stops.filter { City.id(of: $0.id) == city }
    }

    /// Home and work first, then the others.
    public func places(in city: City.ID) -> [SavedPlace] {
        SavedPlace.Kind.allCases.flatMap { kind in
            places.filter { $0.cityID == city && $0.kind == kind }
        }
    }

    public func trips(in city: City.ID) -> [SavedTrip] {
        trips.filter { $0.cityID == city }
    }

    public func contains(_ trip: SavedTrip) -> Bool {
        trips.contains { $0.isSame(as: trip) }
    }

    /// The rider's home, for example. `nil` for places there can be many of.
    public func onlyPlace(_ kind: SavedPlace.Kind) -> SavedPlace? {
        kind.isOnlyOne ? places.first { $0.kind == kind } : nil
    }

    public func isEmpty(in city: City.ID) -> Bool {
        !cities.contains(city)
    }

    /// The cities something is saved in.
    public var cities: Set<City.ID> {
        Set(lines.map { City.id(of: $0.id) } + stops.map { City.id(of: $0.id) })
            .union(places.map(\.cityID) + trips.map(\.cityID))
    }

    // MARK: What the rider does

    /// Saves a line, or forgets it.
    public mutating func toggle(_ line: Line) {
        if contains(line: line.id) {
            lines.removeAll { $0.id == line.id }
        } else {
            lines.append(line.withoutNews)
        }
    }

    /// Saves a stop, or forgets it.
    /// - Parameter ids: Every id of its pole.
    public mutating func toggle(_ stop: Stop, ids: [Stop.ID]) {
        if contains(stop: ids) {
            stops.removeAll { $0.isAt(ids) }
        } else {
            stops.append(SavedStop(stop: stop, ids: ids))
        }
    }

    /// Saves a trip, or forgets it.
    public mutating func toggle(_ trip: SavedTrip) {
        if contains(trip) {
            trips.removeAll { $0.isSame(as: trip) }
        } else {
            trips.append(trip)
        }
    }

    /// Adds a place or changes it. A new home takes the place of the old one.
    public mutating func put(_ place: SavedPlace) {
        guard place.isComplete else { return }
        places.removeAll { $0.id != place.id && $0.kind.isOnlyOne && $0.kind == place.kind }
        if let index = places.firstIndex(where: { $0.id == place.id }) {
            places[index] = place
        } else {
            places.append(place)
        }
    }

    public mutating func remove(_ place: SavedPlace.ID) {
        places.removeAll { $0.id == place }
    }

    // MARK: What the account changes

    mutating func replaceLines(with lines: [Line]) { self.lines = lines }
    mutating func replaceStops(with stops: [SavedStop]) { self.stops = stops }
    mutating func replacePlaces(with places: [SavedPlace]) { self.places = places }

    // MARK: What the city changes

    /// Takes over the names, places and ids that the city's stops have today, in
    /// the language the rider reads now. One that is gone stays as it was.
    public mutating func update(from poles: StopPoles) {
        stops = stops.map { saved in
            guard let stop = saved.ids.lazy.compactMap(poles.stop).first else { return saved }
            return SavedStop(stop: stop, ids: poles.ids(of: stop.id))
        }
    }

    /// The same for lines.
    public mutating func update(from latest: [Line]) {
        let byID = Dictionary(latest.map { ($0.id, $0) }) { first, _ in first }
        lines = lines.map { byID[$0.id]?.withoutNews ?? $0 }
    }
}

extension SavedStop {
    fileprivate func isAt(_ pole: [Stop.ID]) -> Bool {
        ids.contains { pole.contains($0) }
    }
}
