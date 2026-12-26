/// Where the rider went last, in every city. Only the places they asked for,
/// never where they were.
public struct RecentPlaces: Equatable, Codable, Sendable {
    private var places: [City.ID: [TripPlace]] = [:]

    /// More would be a list to search through.
    static let most = 5

    public init() {}

    /// The last first.
    public func places(in city: City.ID) -> [TripPlace] {
        places[city] ?? []
    }

    /// Puts a place first. Those the rider has saved have a place of their own.
    public mutating func add(_ place: TripPlace, in city: City.ID) {
        if case .saved = place.kind { return }
        let others = places(in: city).filter { !$0.isSame(as: place) }
        places[city] = Array(([place] + others).prefix(Self.most))
    }

    public mutating func clear(in city: City.ID) {
        places[city] = nil
    }
}
