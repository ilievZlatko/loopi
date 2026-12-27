/// A way the rider wants to make again, from one place to another.
public struct SavedTrip: Identifiable, Hashable, Codable, Sendable {
    public let cityID: City.ID
    public let from: TripPlace
    public let to: TripPlace

    public init(cityID: City.ID, from: TripPlace, to: TripPlace) {
        self.cityID = cityID
        self.from = from
        self.to = to
    }

    /// From a trip that the rider made. One that began where they stood starts at
    /// its first stop: where they were isn't kept. `nil` for a walk from there.
    public init?(_ trip: Trip, _ journey: Journey, in city: City.ID) {
        guard let to = trip.to.place,
            let from = trip.from.place ?? journey.rides.first.map({ TripPlace($0.from) })
        else { return nil }
        self.init(cityID: city, from: from, to: to)
    }

    public var id: SavedTrip { self }

    /// To plan it now.
    public var trip: Trip { Trip(from: .place(from), to: .place(to)) }

    func isSame(as other: SavedTrip) -> Bool {
        cityID == other.cityID && from.isSame(as: other.from) && to.isSame(as: other.to)
    }
}
