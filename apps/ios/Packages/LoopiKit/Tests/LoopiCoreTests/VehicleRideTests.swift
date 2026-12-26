import LoopiCore
import Testing

struct VehicleRideTests {
    @Test func knowsHowFarItIsOnItsWayToAStop() throws {
        let direction = direction([0, 1000, 2000, 3000])
        let ride = ride(at: 1500, ahead: [2000, 3000])
        #expect(abs(try #require(ride.progress(to: "3000", on: direction)) - 0.5) < 0.01)
        #expect(abs(try #require(ride.progress(to: "2000", on: direction)) - 0.75) < 0.01)
        // It has passed there.
        #expect(ride.progress(to: "1000", on: direction) == nil)
    }

    @Test func saysNothingOnAnotherWay() {
        #expect(
            ride(at: 1500, ahead: [1700]).progress(to: "1700", on: direction([0, 1000, 2000]))
                == nil)
        #expect(ride(at: 0, ahead: []).progress(to: "0", on: direction([0, 1000])) == nil)
    }

    @Test func findsWhereTheRiderGetsOn() {
        let ride = ride(at: 0, ahead: [500, 1000, 4000])
        #expect(ride.boarding(at: ["other", "1000"], near: .metres(400, 0))?.stop.id == "1000")
        // It has passed the stop they came from: no other stop takes its place.
        #expect(ride.boarding(at: ["gone"], near: .metres(400, 0)) == nil)
        #expect(ride.boarding(at: [], near: .metres(700, 0))?.stop.id == "500")
        // Nobody gets on at the last stop, or walks for kilometres.
        #expect(ride.boarding(at: [], near: .metres(4000, 0)) == nil)
        #expect(ride.boarding(at: [], near: nil) == nil)
    }

    private func stop(_ metres: Int) -> Stop {
        Stop(id: "\(metres)", name: "\(metres)", location: .metres(Double(metres), 8))
    }

    private func direction(_ stops: [Int]) -> LineDirection {
        LineDirection(
            id: 0, destination: "",
            stops: stops.map {
                LineStop(stop: stop($0), first: nil, last: nil, next: [])
            },
            route: RoutePath([.metres(0, 0), .metres(Double(stops.last ?? 0), 0)]), runs: true)
    }

    private func ride(at metres: Double, ahead: [Int]) -> VehicleRide {
        VehicleRide(
            vehicle: Vehicle(
                id: "v", tripID: "t", lineID: "l", line: "9", mode: .bus, destination: "",
                location: .metres(metres, 3), seenAt: .sampleNow, next: nil),
            calls: ahead.map {
                .init(
                    stop: stop($0), time: .sampleNow, scheduledTime: .sampleNow, certainty: .live)
            })
    }
}
