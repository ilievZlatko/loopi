import Testing

@testable import LoopiDesign

struct LineRailLayoutTests {
    private let layout = LineRailLayout(stops: [30, 100, 190])

    @Test("a vehicle stands between the stops it drives between")
    func vehicles() {
        #expect(layout.vehicle(before: 1) == 65)
        #expect(layout.vehicle(before: 2) == 145)
        // At the first stop it waits there, and past the last one is nothing.
        #expect(layout.vehicle(before: 0) == 30)
        #expect(layout.vehicle(before: 3) == nil)
    }

    @Test("the tube holds every stop and vehicle")
    func tube() {
        #expect(layout.top < 30 - LineRailLayout.bus / 2)
        #expect(layout.bottom > 190 + LineRailLayout.largeStop / 2)
        for index in 0...2 {
            let end = layout.travelled(before: index) ?? 0
            #expect(end <= layout.bottom)
            #expect(end >= (layout.vehicle(before: index) ?? 0) + LineRailLayout.bus / 2)
        }
        #expect(LineRailLayout(stops: []).bottom >= LineRailLayout(stops: []).top)
    }
}
