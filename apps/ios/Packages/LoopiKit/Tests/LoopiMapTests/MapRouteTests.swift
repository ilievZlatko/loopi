import Foundation
import LoopiCore
import Testing

@testable import LoopiMap

struct MapRouteTests {
    private func stop(_ name: String, _ id: String, east: Double) -> Stop {
        Stop(id: id, name: name, location: Coordinate(latitude: 43.2, longitude: east))
    }

    private func ride(_ line: String, _ from: Stop, _ to: Stop, over between: [Stop] = [])
        -> JourneyLeg
    {
        .ride(
            JourneyRide(
                tripID: line, lineID: line, line: line, mode: .bus, destination: "", from: from,
                to: to, between: between, start: .now, end: .now, scheduledStart: .now,
                scheduledEnd: .now, certainty: .scheduled, seenAt: nil, vehicleID: nil,
                metres: 0, path: RoutePath([from.location, to.location])))
    }

    @Test func `shows a whole journey and names a stop to change at once`() {
        let a = stop("Cathedral", "1", east: 27.90)
        let b = stop("Market", "2", east: 27.92)
        let c = stop("Market", "3", east: 27.921)
        let d = stop("Airport", "4", east: 27.95)
        let home = Coordinate(latitude: 43.2, longitude: 27.899)
        let walk = JourneyLeg.walk(
            JourneyWalk(
                start: .now, end: .now, metres: 80, path: RoutePath([home, a.location])))
        let journey = Journey(
            legs: [
                walk, ride("17", a, b, over: [stop("Museum", "5", east: 27.91)]), ride("9", c, d),
            ],
            isBest: true)

        let route = MapRoute(journey, startsAtRider: false)
        #expect(route.named.map(\.name) == ["Cathedral", "Market", "", "Airport"])
        #expect(route.dots.map(\.name) == ["Museum"])
        #expect(route.numbers.map(\.line) == ["17", "9"])
        #expect(abs(route.numbers[0].place.longitude - 27.91) < 0.0001)
        #expect(route.start == home)
        // Where the last ride ends stands its stop.
        #expect(route.end == nil)
        #expect(route.walks.count == 1)
        #expect(MapRoute(journey, startsAtRider: true).start == nil)
    }
    @Test func `starts at the stop, says when to get off and ends with a flag`() {
        let a = stop("Cathedral", "1", east: 27.90)
        let b = stop("Market", "2", east: 27.92)
        let platform = Coordinate(latitude: 43.2001, longitude: 27.9001)
        let home = Coordinate(latitude: 43.2, longitude: 27.923)
        let toPlatform = JourneyLeg.walk(
            JourneyWalk(
                start: .now, end: .now, metres: 15, path: RoutePath([platform, a.location])))
        let toHome = JourneyLeg.walk(
            JourneyWalk(
                start: .now, end: .now, metres: 240, path: RoutePath([b.location, home])))
        let journey = Journey(legs: [toPlatform, ride("17", a, b), toHome], isBest: true)

        let route = MapRoute(journey, startsAtRider: false, notes: ["2": "Get off 9:02"])
        #expect(route.start == nil)
        #expect(route.end == home)
        #expect(route.named.map(\.name) == ["Cathedral", "Market\nGet off 9:02"])
    }
}
