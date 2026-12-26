import LoopiCore
import Testing

struct RoutePathTests {
    @Test func readsAPolyline() throws {
        // The example from Google's description of the format.
        let route = try #require(RoutePath(polyline: "_p~iF~ps|U_ulLnnqC_mqNvxq`@"))
        #expect(
            route.points == [
                Coordinate(latitude: 38.5, longitude: -120.2),
                Coordinate(latitude: 40.7, longitude: -120.95),
                Coordinate(latitude: 43.252, longitude: -126.453),
            ])
    }

    @Test(arguments: ["", "_p~iF~ps|U", "_p~iF", "\u{1}\u{2}"])
    func refusesWhatIsNoRoute(text: String) {
        #expect(RoutePath(polyline: text) == nil)
    }

    @Test func findsAPlaceAlongTheWay() {
        let route = RoutePath([.metres(0, 0), .metres(1000, 0), .metres(1000, 1000)])
        #expect(abs(route.length - 2000) < 2)
        #expect(abs(route.distance(to: .metres(400, 30)) - 400) < 2)
        #expect(abs(route.distance(to: .metres(980, 500)) - 1500) < 2)
        // Before the start and past the end.
        #expect(route.distance(to: .metres(-300, 0)) == 0)
        #expect(abs(route.distance(to: .metres(1000, 1300)) - 2000) < 2)
    }

    @Test func tellsTheWayOutFromTheWayBack() {
        // There and back through the same street.
        let route = RoutePath([.metres(0, 0), .metres(1000, 0), .metres(0, 0)])
        #expect(abs(route.distance(to: .metres(300, 10)) - 300) < 2)
        #expect(abs(route.distance(to: .metres(300, 10), after: 900) - 1700) < 2)
        let stops = [0, 500, 1000, 500, 0].enumerated().map { index, east in
            Stop(id: "\(index)", name: "", location: .metres(Double(east), 5))
        }
        let places = route.distances(to: stops)
        for (place, expected) in zip(places, [0, 500, 1000, 1500, 2000]) {
            #expect(abs(place - Double(expected)) < 3)
        }
    }
}

extension Coordinate {
    /// So many metres east and north of a corner in Varna.
    static func metres(_ east: Double, _ north: Double) -> Coordinate {
        let latitude = 43.2 + north / 111_195
        return Coordinate(
            latitude: latitude, longitude: 27.9 + east / (111_195 * 0.728_969))
    }
}
