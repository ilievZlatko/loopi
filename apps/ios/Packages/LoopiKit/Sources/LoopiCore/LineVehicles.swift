/// A line's vehicles right now, one way: where they are, or without live data
/// where the timetable puts them.
public struct LineVehicles: Hashable, Sendable {
    public struct Place: Identifiable, Hashable, Sendable {
        public let id: Vehicle.ID
        /// The stop it comes to next.
        public let nextStopID: Stop.ID?
        /// `nil` for one that only the timetable puts there.
        public let vehicle: Vehicle?

        public init(id: Vehicle.ID, nextStopID: Stop.ID?, vehicle: Vehicle?) {
            self.id = id
            self.nextStopID = nextStopID
            self.vehicle = vehicle
        }

        public var isLive: Bool { vehicle != nil }
    }

    public let places: [Place]

    public init(places: [Place]) {
        self.places = places
    }

    /// Those that say themselves where they are.
    public var live: [Vehicle] { places.compactMap(\.vehicle) }
}
