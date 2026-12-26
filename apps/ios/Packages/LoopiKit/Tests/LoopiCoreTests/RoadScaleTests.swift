import Testing

@testable import LoopiCore

struct RoadScaleTests {
    @Test(arguments: [
        ([], 12), ([3, 6, 8, 11], 12), ([3, 6, 8, 40], 12), ([7, 9, 62], 12), ([3, 6, 13], 24),
        ([3, 25], 36), ([50], 60), ([61, 70], 12),
    ])
    func `covers what leaves soon`(minutesLeft: [Double], minutes: Double) {
        #expect(RoadScale(for: minutesLeft).minutes == minutes)
    }

    @Test func `its marks are on the road`() {
        for minutes in [10.0, 20, 30, 50] {
            let scale = RoadScale(for: [minutes])
            #expect(scale.ticks.allSatisfy { Double($0) < scale.minutes })
        }
    }
}
