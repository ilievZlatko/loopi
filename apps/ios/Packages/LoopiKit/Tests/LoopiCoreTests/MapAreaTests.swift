import LoopiCore
import Testing

struct MapAreaTests {
    private let screen = MapArea(
        center: Coordinate(latitude: 42.6977, longitude: 23.3219), radius: 1000)

    @Test func isWidenedUpToTheLimit() {
        #expect(screen.widened(limit: 5000).radius == 1500)
        #expect(screen.widened(limit: 1200).radius == 1200)
        #expect(screen.widened(limit: 5000).center == screen.center)
    }

    /// 0.001 degrees north is 111 metres.
    @Test(arguments: [(0.004, true), (0.005, false)])
    func containsASmallMove(north: Double, isInside: Bool) {
        let moved = MapArea(
            center: Coordinate(
                latitude: screen.center.latitude + north, longitude: screen.center.longitude),
            radius: screen.radius)
        #expect(screen.widened(limit: 5000).contains(moved) == isInside)
    }

    @Test func containsAZoomInButNotAZoomOut() {
        let near = MapArea(center: screen.center, radius: 400)
        #expect(screen.contains(near))
        #expect(!near.contains(screen))
    }
}
