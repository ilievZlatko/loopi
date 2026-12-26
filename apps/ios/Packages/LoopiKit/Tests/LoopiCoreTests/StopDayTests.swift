import Foundation
import LoopiCore
import Testing

struct StopDayTests {
    private let sofia = TimeZone(identifier: "Europe/Sofia")!

    @Test func groupsTheTimesByLinePlaceAndHour() throws {
        // `sampleNow` is 12:44 in Sofia.
        let day = StopDay(
            isFromEndedTimetable: false, lines: [line("9"), line("17"), line("20")],
            departures: [
                .sample(line: "17", in: 1), .sample(line: "9", to: "Port", in: 2),
                .sample(line: "17", in: 11), .sample(line: "17", in: 20),
                .sample(line: "17", to: "Depot", in: 30),
            ])
        let tables = day.tables(in: sofia)
        #expect(tables.map(\.line) == ["9", "17", "17"])
        #expect(tables.map(\.id.destination) == ["Port", "Sea Garden", "Depot"])
        #expect(tables[1].hours.map(\.departures.count) == [2, 1])
        #expect(tables[1].hours[0].id == .sampleNow - 44 * 60)

        #expect(day.tables(of: "varna:9", in: sofia).count == 1)
        #expect(tables[1].next(at: .sampleNow + 120)?.scheduledTime == .sampleNow + 660)
        #expect(tables[1].next(at: .sampleNow + 9000) == nil)
    }

    @Test func joinsTheTimesOfOnePole() throws {
        let tram = StopDay(
            isFromEndedTimetable: false, lines: [line("1")],
            departures: [.sample(line: "1", in: 5)])
        let bus = StopDay(
            isFromEndedTimetable: true, lines: [line("9")],
            departures: [.sample(line: "9", in: 3), .sample(line: "9", in: 8)])
        let both = try #require(StopDay(merging: [tram, bus]))
        #expect(both.lines.map(\.name) == ["1", "9"])
        #expect(both.departures.map(\.line) == ["9", "1", "9"])
        #expect(both.isFromEndedTimetable)
        #expect(StopDay(merging: []) == nil)
    }

    @Test func countsDaysInTheCitysOwnTime() {
        // 23:30 on 26 December in Sofia is still 21:30 in London.
        let evening = Date(timeIntervalSince1970: 1_798_320_600)
        #expect(ServiceDay(of: evening, in: sofia).text == "2026-12-26")
        #expect(ServiceDay(of: evening + 3600, in: sofia).text == "2026-12-27")
        #expect(ServiceDay(of: evening, in: sofia).adding(days: 6).text == "2027-01-01")
        // Over the change to summer time.
        let march = ServiceDay(of: Date(timeIntervalSince1970: 1_806_100_000), in: sofia)
        #expect(march.adding(days: 7).adding(days: -7) == march)
    }

    private func line(_ name: String) -> Line {
        Line(id: "varna:\(name)", name: name, mode: .bus, from: "", to: "", isLive: false)
    }
}
