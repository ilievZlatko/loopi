import Foundation
import LoopiCore
import Testing

struct VehicleTests {
    @Test func isLiveForNinetySeconds() {
        let vehicle = vehicle(seenAt: .sampleNow)
        #expect(vehicle.isLive(at: .sampleNow + 90))
        #expect(!vehicle.isLive(at: .sampleNow + 91))
    }

    @Test(arguments: [(200.0, 0.0, 3), (-120, 0, 0), (20, 0, 0)])
    func knowsHowLateItIs(time: Double, scheduled: Double, late: Int) {
        let next = Vehicle.Call(
            stop: stop, time: .sampleNow + time, scheduledTime: .sampleNow + scheduled)
        #expect(vehicle(next: next).minutesLate == late)
    }

    @Test func isNotLateWhenWeDoNotKnow() {
        #expect(vehicle().minutesLate == 0)
        let next = Vehicle.Call(stop: stop, time: .sampleNow, scheduledTime: nil)
        #expect(vehicle(next: next).minutesLate == 0)
    }

    @Test func countsTheMinutesToItsNextStop() {
        let next = Vehicle.Call(stop: stop, time: .sampleNow + 90, scheduledTime: nil)
        #expect(next.minutesLeft(at: .sampleNow) == 1.5)
        let unknown = Vehicle.Call(stop: stop, time: nil, scheduledTime: nil)
        #expect(unknown.minutesLeft(at: .sampleNow) == nil)
    }

    private let stop = Stop(
        id: "varna:1", name: "Cathedral", location: Coordinate(latitude: 43.2, longitude: 27.9))

    private func vehicle(seenAt: Date = .sampleNow, next: Vehicle.Call? = nil) -> Vehicle {
        Vehicle(
            id: "varna:7", tripID: "varna:t", lineID: "varna:17", line: "17", mode: .bus,
            destination: "Sea Garden", location: stop.location, seenAt: seenAt, next: next)
    }
}
