import CoreGraphics
import Testing

@testable import LoopiDesign

struct RoadSpacingTests {
    @Test func `what has room stands where it wants`() {
        let spacing = RoadSpacing(heights: [140, 76, 58])
        #expect(spacing.centers(wanted: [100, 250, 400], length: 480) == [100, 250, 400])
    }

    @Test(arguments: [[0, 0, 0, 0], [10, 20, 30, 40], [470, 470, 470, 470], [0, 240, 240, 480]])
    func `nothing overlaps or leaves the road`(wanted: [CGFloat]) {
        let heights: [CGFloat] = [140, 76, 58, 58]
        let centers = RoadSpacing(heights: heights).centers(wanted: wanted, length: 480)

        #expect(centers[0] - 70 >= 0)
        #expect(centers[3] + 29 <= 480)
        for index in 1..<4 {
            let between = centers[index] - centers[index - 1]
            #expect(between >= (heights[index] + heights[index - 1]) / 2 + RoadSpacing.gap)
        }
    }

    @Test func `a road that is too short grows`() {
        let spacing = RoadSpacing(heights: [140, 140])
        #expect(spacing.shortest == 280 + RoadSpacing.gap)
        #expect(spacing.centers(wanted: [0, 0], length: 100) == [70, 210 + RoadSpacing.gap])
    }

    @Test func `an empty road is fine`() {
        #expect(RoadSpacing(heights: []).shortest == 0)
        #expect(RoadSpacing(heights: []).centers(wanted: [], length: 480).isEmpty)
    }
}
