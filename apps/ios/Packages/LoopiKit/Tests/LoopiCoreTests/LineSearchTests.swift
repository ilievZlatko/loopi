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

    @Test func `takes the poles of a stop for one goal`() {
        let stops = [
            stop("Opera", at: 0), stop("Opera", at: 60), stop("Opera", at: 5000),
            stop("Opera Square", at: 90),
        ]
        let goals = LineSearch("opera").goals(in: stops, limit: 9)
        #expect(goals.map(\.id) == ["Opera0.0", "Opera5000.0", "Opera Square90.0"])
        #expect(LineSearch("opera").goals(in: stops, limit: 1).count == 1)
    }

    private func stop(_ name: String, at metres: Double) -> Stop {
        Stop(id: "\(name)\(metres)", name: name, location: .metres(metres, 0))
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
