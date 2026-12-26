import LoopiCore
import Testing

struct StopPolesTests {
    @Test func countsAPoleOnce() {
        let poles = StopPoles([
            stop("sofia:A2336"), stop("sofia:TM2336"), stop("sofia:TB2336"),
            stop("sofia:A2337", latitude: 42.7004),
            stop("sofia:A1", name: "Another"),
        ])
        #expect(poles.stops.map(\.id) == ["sofia:A2336", "sofia:A2337", "sofia:A1"])
        #expect(poles.ids(of: "sofia:A2336") == ["sofia:A2336", "sofia:TM2336", "sofia:TB2336"])
        #expect(poles.ids(of: "sofia:A2337") == ["sofia:A2337"])
        // By another id of the pole, or of a stop we don't know.
        #expect(poles.stop("sofia:TB2336")?.id == "sofia:A2336")
        #expect(poles.ids(of: "sofia:TB2336") == poles.ids(of: "sofia:A2336"))
        #expect(poles.stop("sofia:X") == nil)
        #expect(poles.ids(of: "sofia:X") == ["sofia:X"])
    }

    private func stop(
        _ id: String, name: String = "Central Market Hall", latitude: Double = 42.7000198
    ) -> Stop {
        Stop(
            id: id, name: name,
            location: Coordinate(latitude: latitude, longitude: 23.3224144))
    }
}
