import Testing

@testable import LoopiCore

struct RecentPlacesTests {
    private func place(_ name: String, _ kind: TripPlace.Kind = .place, north: Double = 43.2)
        -> TripPlace
    {
        TripPlace(
            kind: kind, name: name, location: Coordinate(latitude: north, longitude: 27.9))
    }

    @Test func `keeps the last few of each city, the last first`() {
        var recent = RecentPlaces()
        for name in ["a", "b", "c", "d", "e", "f"] { recent.add(place(name), in: "varna") }
        recent.add(place("z"), in: "sofia")
        #expect(recent.places(in: "varna").map(\.name) == ["f", "e", "d", "c", "b"])

        recent.clear(in: "varna")
        #expect(recent.places(in: "varna").isEmpty)
        #expect(recent.places(in: "sofia").map(\.name) == ["z"])
    }

    @Test func `a place again moves up, one with the same name elsewhere is another`() {
        var recent = RecentPlaces()
        recent.add(place("Cathedral", .stop), in: "varna")
        recent.add(place("Market"), in: "varna")
        recent.add(place("Cathedral", .stop, north: 43.2005), in: "varna")
        #expect(recent.places(in: "varna").map(\.name) == ["Cathedral", "Market"])
        recent.add(place("Market", north: 43.25), in: "varna")
        #expect(recent.places(in: "varna").count == 3)
    }

    @Test func `leaves out what the rider has saved`() {
        var recent = RecentPlaces()
        recent.add(place("Home", .saved(.home)), in: "varna")
        #expect(recent.places(in: "varna").isEmpty)
    }
}
