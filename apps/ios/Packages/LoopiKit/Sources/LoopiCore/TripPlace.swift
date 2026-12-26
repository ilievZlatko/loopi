/// A place with a name that a trip starts or ends at.
public struct TripPlace: Hashable, Codable, Sendable {
    public enum Kind: Hashable, Codable, Sendable {
        /// An address, or anything the map has a name for.
        case place
        case stop
        /// One the rider has saved. The app has its own word for most of them.
        case saved(SavedPlace.Kind)
    }

    public let kind: Kind
    public let name: String
    public let location: Coordinate

    public init(kind: Kind, name: String, location: Coordinate) {
        self.kind = kind
        self.name = name
        self.location = location
    }

    public init(_ stop: Stop) {
        self.init(kind: .stop, name: stop.name, location: stop.location)
    }

    public init(_ place: Place) {
        self.init(kind: .place, name: place.name, location: place.location)
    }

    public init(_ place: SavedPlace) {
        self.init(kind: .saved(place.kind), name: place.name, location: place.location)
    }

    /// Whether both are the same place to a rider: the two poles of a stop are.
    func isSame(as other: TripPlace) -> Bool {
        name == other.name && location.metres(to: other.location) < 150
    }
}
