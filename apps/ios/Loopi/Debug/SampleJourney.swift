#if DEBUG
    import Foundation
    import LoopiCore

    /// A journey made up for the gallery: 4 minutes on foot, 12 in a live bus, a
    /// wait of 5, then 10 in a tram by the timetable.
    enum SampleJourney {
        static let journey = Journey(
            legs: [
                .walk(
                    JourneyWalk(
                        start: minute(0), end: minute(4), metres: 280, path: RoutePath([]))),
                .ride(ride("17", .bus, from: 4, to: 16, .live)),
                .ride(ride("9", .tram, from: 21, to: 31, .scheduled)),
            ],
            isBest: true)

        private static func ride(
            _ line: String, _ mode: VehicleMode, from start: Double, to end: Double,
            _ certainty: Certainty
        ) -> JourneyRide {
            JourneyRide(
                tripID: "sample:\(line)", lineID: "sample:\(line)", line: line, mode: mode,
                destination: "", from: stop, to: stop, between: [], start: minute(start),
                end: minute(end), scheduledStart: minute(start), scheduledEnd: minute(end),
                certainty: certainty, seenAt: nil, vehicleID: nil, metres: 0,
                path: RoutePath([]))
        }

        private static func minute(_ minute: Double) -> Date {
            Date(timeIntervalSince1970: minute * 60)
        }

        private static let stop = Stop(
            id: "sample:1", name: "", location: Coordinate(latitude: 43.2, longitude: 27.9))
    }
#endif
