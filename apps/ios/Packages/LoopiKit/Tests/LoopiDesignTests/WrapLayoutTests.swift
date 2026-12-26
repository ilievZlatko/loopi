import CoreGraphics
import Testing

@testable import LoopiDesign

struct WrapLayoutTests {
    @Test func goesOnInTheNextRow() {
        let (frames, size) = WrapLayout.arrange(
            [40, 40, 40].map { CGSize(width: $0, height: 20) }, width: 100, spacing: 10)

        #expect(frames.map(\.minX) == [0, 50, 0])
        #expect(frames.map(\.minY) == [0, 0, 30])
        #expect(size == CGSize(width: 90, height: 50))
    }

    @Test func standsInTheMiddleOfItsRow() {
        let (frames, _) = WrapLayout.arrange(
            [CGSize(width: 30, height: 12), CGSize(width: 30, height: 32)], width: 100,
            spacing: 8)

        #expect(frames[0].midY == frames[1].midY)
    }

    @Test func neverGetsWiderThanItsPlace() {
        let (frames, size) = WrapLayout.arrange(
            [CGSize(width: 300, height: 20), CGSize(width: 30, height: 20)], width: 100,
            spacing: 8)

        #expect(frames[0].width == 100)
        #expect(frames[1].minY == 28)
        #expect(size.width == 100)
    }

    @Test func fitsInItsOwnRoundedWidth() {
        let (frames, _) = WrapLayout.arrange(
            [40.2, 40.1].map { CGSize(width: $0, height: 20) }, width: 90, spacing: 10)

        #expect(frames.map(\.minY) == [0, 0])
    }

    @Test func takesNoRoomWhenEmpty() {
        #expect(WrapLayout.arrange([], width: 100, spacing: 8).size == .zero)
    }
}
