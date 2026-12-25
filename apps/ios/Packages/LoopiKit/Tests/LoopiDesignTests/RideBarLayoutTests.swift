import Testing

@testable import LoopiDesign

struct RideBarLayoutTests {
    @Test(arguments: [-1, 0, 0.3, 0.7, 1, 2])
    func `the bus stays inside the tube`(progress: Double) {
        let bar = RideBarLayout(width: 334, progress: progress)
        #expect(bar.busCenter - RideBarLayout.bus / 2 >= 0)
        #expect(bar.busCenter + RideBarLayout.bus / 2 <= 334)
        #expect(bar.travelled <= 334)
    }

    @Test func `a stop goes away when the bus reaches it`() {
        let early = RideBarLayout(width: 334, progress: 0.2)
        let late = RideBarLayout(width: 334, progress: 0.6)
        #expect(early.center(ofStop: 0.5) != nil)
        #expect(late.center(ofStop: 0.5) == nil)
        #expect(late.center(ofStop: 1) != nil)
    }

    @Test func `at the end of the ride no stop is left`() {
        #expect(RideBarLayout(width: 334, progress: 1).center(ofStop: 1) == nil)
    }
}
