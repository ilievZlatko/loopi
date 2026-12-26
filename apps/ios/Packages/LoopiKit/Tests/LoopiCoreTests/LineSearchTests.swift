import LoopiCore
import Testing

struct LineSearchTests {
    private let lines = [
        line("1", .tram, "Orlandovtsi", "Ivan Vazov"), line("9", .bus, "Hladilnika", "Iztok"),
        line("9", .trolleybus, "Borovo", "Гара Изток"), line("94", .bus, "Darvenitsa", "Център"),
    ]

    @Test func showsEverythingWithoutWords() {
        #expect(LineSearch("  ").lines(in: lines).count == 4)
        #expect(LineSearch("").lines(in: lines, mode: .bus).map(\.name) == ["9", "94"])
        #expect(LineSearch(" ").stops(in: [stop("Opera")]).isEmpty)
    }

    @Test func putsTheExactNumberFirst() {
        #expect(LineSearch("9").lines(in: lines.reversed()).map(\.name) == ["9", "9", "94"])
    }

    @Test func findsALineByItsEnds() {
        #expect(LineSearch("изток").lines(in: lines).map(\.from) == ["Borovo"])
        #expect(LineSearch("vazov").lines(in: lines).map(\.name) == ["1"])
        #expect(LineSearch("nowhere").lines(in: lines).isEmpty)
    }

    @Test func putsStopsThatBeginWithTheWordsFirst() {
        let stops = [stop("Bul. Vitosha"), stop("Vitosha Metro"), stop("Opera"), stop("Vítosha")]
        #expect(
            LineSearch("vitosha").stops(in: stops).map(\.name)
                == ["Vítosha", "Vitosha Metro", "Bul. Vitosha"])
    }

    private static func line(
        _ name: String, _ mode: VehicleMode, _ from: String, _ to: String
    ) -> Line {
        Line(
            id: "sofia:\(mode)\(name)", name: name, mode: mode, from: from, to: to, isLive: true)
    }

    private func stop(_ name: String) -> Stop {
        Stop(id: name, name: name, location: .metres(0, 0))
    }
}
