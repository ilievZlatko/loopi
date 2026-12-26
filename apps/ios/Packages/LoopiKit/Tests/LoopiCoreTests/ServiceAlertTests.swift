import Foundation
import Testing

@testable import LoopiCore

struct ServiceAlertTests {
    private let now = Date(timeIntervalSince1970: 1_798_300_000)

    @Test func findsWhatIsAboutALine() {
        let alerts = CityAlerts(
            isAvailable: true,
            alerts: [alert("a", lines: [line("3", .tram)]), alert("b", lines: [line("78", .bus)])],
            askedAt: now)

        #expect(alerts.about("sofia:tram-3").map(\.id) == ["a"])
        #expect(alerts.about("sofia:trolleybus-3").isEmpty)
    }

    @Test func putsTheRidersOwnLinesApart() {
        let alerts = CityAlerts(
            isAvailable: true,
            alerts: [
                alert("a", lines: [line("3", .tram), line("4", .tram)]),
                alert("b", lines: [line("78", .bus)]), alert("c"),
            ], askedAt: now)

        let split = alerts.split(by: ["sofia:tram-4"])
        #expect(split.own.map(\.id) == ["a"])
        #expect(split.others.map(\.id) == ["b", "c"])
        #expect(alerts.split(by: []).own.isEmpty)
    }

    @Test func groupsItsLinesByKind() {
        let groups = alert(
            "a", lines: [line("3", .tram), line("3", .trolleybus), line("4", .tram)]
        ).linesByMode

        #expect(groups.map(\.mode) == [.tram, .trolleybus])
        #expect(groups.map { $0.lines.map(\.name) } == [["3", "4"], ["3"]])
    }

    @Test func knowsWhetherItIsStillAhead() {
        #expect(alert("a", start: now.addingTimeInterval(60)).isAhead(at: now))
        #expect(!alert("a", start: now).isAhead(at: now))
        #expect(!alert("a", start: nil).isAhead(at: now))
    }

    private func alert(_ id: String, lines: [Line] = [], start: Date? = nil) -> ServiceAlert {
        ServiceAlert(
            id: id, effect: .detour, text: "…", language: "bg", lines: lines, start: start,
            address: nil)
    }

    private func line(_ name: String, _ mode: VehicleMode) -> Line {
        Line(
            id: "sofia:\(mode.rawValue)-\(name)", name: name, mode: mode, from: "A", to: "B",
            isLive: true)
    }
}
