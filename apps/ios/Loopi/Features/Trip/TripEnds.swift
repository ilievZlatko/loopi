import LoopiCore

/// Where a trip really starts and ends, if we can tell.
enum TripEnds {
    case known(RoutesModel.Ends)
    /// A first position may still come.
    case looking
    /// The rider hasn't said whether we may know where they are.
    case notAsked
    /// We may not, or the phone doesn't know.
    case unknown
    /// The rider isn't in this city.
    case riderIsOutside
}

extension Trip {
    /// - Parameter location: Read only when the trip starts or ends at the rider.
    @MainActor func ends(in city: City, for location: RiderLocation) -> TripEnds {
        let rider: Coordinate
        if from == .rider || to == .rider {
            guard let position = location.position else {
                if location.isLooking { return .looking }
                return location.access == .notAsked ? .notAsked : .unknown
            }
            // Without the area of the city, the API says whether it is outside.
            guard city.area == nil || city.contains(position) else { return .riderIsOutside }
            rider = position
        } else {
            rider = city.center
        }
        return .known(
            .init(start: from.place?.location ?? rider, end: to.place?.location ?? rider))
    }
}
