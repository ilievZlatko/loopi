import Foundation
import Testing

@testable import LoopiCore

struct CaughtRideTests {
    private let stops = (0...4).map {
        Stop(id: "varna:\($0)", name: "\($0)", location: .metres(Double($0) * 1000, 5))
    }

    private var direction: LineDirection {
        LineDirection(
            id: 0, destination: "4",
            stops: stops.enumerated().map { index, stop in
                LineStop(
                    stop: stop, first: nil, last: nil,
                    next: [
                        .init(
                            tripID: "varna:17", time: .sampleNow + Double(index) * 180,
                            scheduledTime: .sampleNow + Double(index) * 180, certainty: .scheduled)
                    ])
            }, route: RoutePath([.metres(0, 0), .metres(2500, 0), .metres(4000, 0)]), runs: true)
    }

    @Test func `rides from the rider's stop to where they get off`() throws {
        let journey = try #require(
            Journey(
                catching: .sample(in: 3, .scheduled), at: ["varna:1"], to: "varna:3",
                on: direction, following: nil))
        let ride = try #require(journey.rides.first)
        #expect(journey.legs.count == 1)
        #expect(ride.from == stops[1])
        #expect(ride.to == stops[3])
        #expect(ride.between == [stops[2]])
        #expect(ride.start == .sampleNow + 180)
        #expect(ride.end == .sampleNow + 540)
        #expect(abs(ride.path.length - 2000) < 5)
        #expect(ride.path.points.count == 3)
        #expect(direction.stops(after: ["varna:1"]) == Array(stops[2...]))
    }

    @Test func `the vehicle itself knows best when it is there`() throws {
        let vehicle = Vehicle(
            id: "bus", tripID: "varna:17", lineID: "varna:17", line: "17", mode: .bus,
            destination: "4", location: stops[0].location, seenAt: .sampleNow, next: nil)
        let call = VehicleRide.Call(
            stop: stops[3], time: .sampleNow + 660, scheduledTime: .sampleNow + 540,
            certainty: .live)
        let journey = Journey(
            catching: .sample(in: 5, scheduledIn: 3), at: ["varna:1"], to: "varna:3",
            on: direction, following: VehicleRide(vehicle: vehicle, calls: [call]))
        #expect(journey?.rides.first?.end == .sampleNow + 660)
        #expect(journey?.rides.first?.scheduledEnd == .sampleNow + 540)
        #expect(journey?.rides.first?.minutesLate == 2)
    }

    @Test func `not back, and not from a stop it doesn't pass`() {
        for (pole, end) in [("varna:3", "varna:1"), ("varna:9", "varna:3"), ("varna:3", "varna:3")]
        {
            #expect(
                Journey(
                    catching: .sample(in: 3), at: [pole], to: end, on: direction, following: nil)
                    == nil)
        }
    }

    @Test func `saves a trip without where the rider stood`() throws {
        let journey = TripCases.journey
        let end = TripPlace(kind: .place, name: "Sea Garden", location: .metres(5000, 0))
        let saved = try #require(SavedTrip(Trip(to: .place(end)), journey, in: "varna"))
        #expect(saved.from.name == "Kozirkata")
        var items = SavedItems()
        items.toggle(saved)
        #expect(items.contains(saved))
        #expect(!items.isEmpty(in: "varna"))
        let data = try JSONEncoder().encode(items)
        #expect(try JSONDecoder().decode(SavedItems.self, from: data) == items)
        items.toggle(saved)
        #expect(items.trips.isEmpty)
        // A file from before there were trips.
        let old = Data(#"{"lines":[],"stops":[],"places":[]}"#.utf8)
        #expect(try JSONDecoder().decode(SavedItems.self, from: old) == SavedItems())
    }
}
