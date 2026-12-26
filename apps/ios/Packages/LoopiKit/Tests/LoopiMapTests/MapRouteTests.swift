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
                path: RoutePath([from.location, to.location])))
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
        #expect(route.end == d.location)
        #expect(route.walks.count == 1)
        #expect(MapRoute(journey, startsAtRider: true).start == nil)
    }
}
