import CoreGraphics
import Testing

@testable import LoopiDesign

struct JourneyBarLayoutTests {
    private func part(_ share: Double, _ narrowest: CGFloat) -> JourneyBarLayout.Part {
        .init(share: share, narrowest: narrowest)
    }

    @Test func sharesTheBarByTime() {
        let widths = JourneyBarLayout.widths(
            of: [part(2, 10), part(15, 30), part(3, 10)], in: 200)
        #expect(widths == [20, 150, 30])
    }

    @Test func keepsShortPartsVisible() {
        let widths = JourneyBarLayout.widths(
            of: [part(0, 14), part(1, 30), part(59, 30)], in: 200)
        #expect(widths == [14, 30, 156])
    }

    @Test func squeezesWhenThereAreTooMany() {
        let widths = JourneyBarLayout.widths(of: [part(1, 100), part(1, 300)], in: 200)
        #expect(widths == [50, 150])
    }

    @Test func standsOnTheSharedScale() {
        let place = JourneyBarLayout.place(from: 0.25, to: 0.75, narrowest: 40, in: 200)
        #expect(place == (50, 100))
        // A short one at the end stays inside.
        let last = JourneyBarLayout.place(from: 0.95, to: 1, narrowest: 40, in: 200)
        #expect(last == (160, 40))
    }
}
