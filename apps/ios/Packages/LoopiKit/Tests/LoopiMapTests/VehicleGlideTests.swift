import Foundation
import LoopiCore
import Testing

@testable import LoopiMap

struct VehicleGlideTests {
    @Test func drivesFromTheOldPlaceToTheNew() throws {
        var glide = VehicleGlide()
        glide.drive(to: [bus("a", 43.2)], at: 0)
        // The first time it is simply there.
        #expect(!glide.isDriving(at: 0))
        #expect(glide.places(at: 0)["a"]?.latitude == 43.2)

        glide.drive(to: [bus("a", 43.202)], at: 10)
        #expect(glide.isDriving(at: 11))
        #expect(glide.places(at: 10)["a"]?.latitude == 43.2)
        let half = try #require(glide.places(at: 11)["a"]?.latitude)
        #expect(abs(half - 43.201) < 0.000_001)
        #expect(glide.places(at: 12)["a"]?.latitude == 43.202)
        #expect(!glide.isDriving(at: 12))
    }

    @Test func turnsWhereItIsWhenNewsComesOnTheWay() throws {
        var glide = VehicleGlide()
        glide.drive(to: [bus("a", 43.2)], at: 0)
        glide.drive(to: [bus("a", 43.202)], at: 10)
        let half = try #require(glide.places(at: 11)["a"])
        glide.drive(to: [bus("a", 43.2)], at: 11)
        #expect(glide.places(at: 11)["a"] == half)
    }

    @Test func jumpsWhenItIsFarOrMustBeStill() {
        var glide = VehicleGlide()
        glide.drive(to: [bus("a", 43.2), bus("b", 43.2)], at: 0)
        glide.drive(to: [bus("a", 43.25)], at: 10)
        #expect(!glide.isDriving(at: 10))
        #expect(glide.places(at: 10).keys.sorted() == ["a"])
        glide.drive(to: [bus("a", 43.251)], at: 20, isStill: true)
        #expect(glide.places(at: 20)["a"]?.latitude == 43.251)
    }

    private func bus(_ id: String, _ latitude: Double) -> Vehicle {
        Vehicle(
            id: id, tripID: id, lineID: "l", line: "9", mode: .bus, destination: "",
            location: Coordinate(latitude: latitude, longitude: 27.9), seenAt: .now, next: nil)
    }
}

struct CoordinateBoundsTests {
    @Test func holdsEveryPlaceAndIsNeverTiny() throws {
        let a = Coordinate(latitude: 43.2, longitude: 27.9)
        let b = Coordinate(latitude: 43.3, longitude: 27.8)
        let both = try #require(CoordinateBounds(around: [a, b]))
        #expect(both.southWest == Coordinate(latitude: 43.2, longitude: 27.8))
        #expect(both.northEast == Coordinate(latitude: 43.3, longitude: 27.9))
        let one = try #require(CoordinateBounds(around: [a]))
        #expect(one.southWest.metres(to: one.northEast) > 300)
        #expect(CoordinateBounds(around: []) == nil)
    }
}
