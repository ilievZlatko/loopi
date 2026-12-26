import Foundation
import LoopiCore
import LoopiStore
import Testing

struct OfflineCopiesTests {
    private let folder = URL.temporaryDirectory.appending(path: "OfflineCopiesTests \(UUID())")
    private let now = Date(timeIntervalSince1970: 1_798_281_840)
    private let line = Line(
        id: "varna:17", name: "17", mode: .bus, from: "A", to: "B", isLive: false)

    @Test func opensACopyAtTheNextStart() async {
        defer { try? FileManager.default.removeItem(at: folder) }
        await OfflineCopies(folder: folder)
            .keep([line], as: .lines(in: "varna", names: .bulgarian), at: now)

        let copies = OfflineCopies(folder: folder)
        let copy = await copies.kept(.lines(in: "varna", names: .bulgarian))
        #expect(copy?.value == [line])
        #expect(copy?.at == now)
        // Another language has other names, and another city other lines.
        #expect(await copies.kept(.lines(in: "varna", names: .german)) == nil)
        #expect(await copies.kept(.lines(in: "sofia", names: .bulgarian)) == nil)
    }

    @Test func keepsAWholeLineAndAWholeTimetable() async throws {
        defer { try? FileManager.default.removeItem(at: folder) }
        let copies = OfflineCopies(folder: folder)
        let day = ServiceDay(of: now, in: try #require(TimeZone(identifier: "Europe/Sofia")))
        let stop = Stop(
            id: "varna:1/2", name: "Stop", location: Coordinate(latitude: 43.2, longitude: 27.9))
        let route = try #require(RoutePath(polyline: "_p~iF~ps|U_ulLnnqC_mqNvxq`@"))
        let lineDay = LineDay(
            line: line, isFromEndedTimetable: false,
            directions: [
                LineDirection(
                    id: 0, destination: "B",
                    stops: [LineStop(stop: stop, first: now, last: nil, next: [])], route: route,
                    runs: true)
            ], askedAt: now)
        await copies.keep(lineDay, as: .line(line.id, on: day, in: .english))
        #expect(await copies.kept(.line(line.id, on: day, in: .english))?.value == lineDay)
        #expect(
            await copies.kept(.line(line.id, on: day.adding(days: 1), in: .english)) == nil)

        let stopDay = StopDay(isFromEndedTimetable: true, lines: [line], departures: [])
        await copies.keep(stopDay, as: .stop(["varna:1/2", "varna:0"], on: day, in: .english))
        #expect(
            await copies.kept(.stop(["varna:0", "varna:1/2"], on: day, in: .english))?.value
                == stopDay)
    }

    @Test func knowsHowOldACopyIs() async {
        defer { try? FileManager.default.removeItem(at: folder) }
        let copies = OfflineCopies(folder: folder)
        let key = CopyKey.lines(in: "varna", names: .english)
        #expect(await !copies.has(key, notOlderThan: 100, at: now))
        await copies.keep([line], as: key, at: now)
        #expect(await copies.has(key, notOlderThan: 100, at: now + 99))
        #expect(await !copies.has(key, notOlderThan: 100, at: now + 101))
    }

    @Test func removesOldDaysButNoLists() async {
        defer { try? FileManager.default.removeItem(at: folder) }
        let copies = OfflineCopies(folder: folder)
        let day = ServiceDay(of: now, in: .gmt)
        let list = CopyKey.lines(in: "varna", names: .english)
        let timetable = CopyKey.stop(["varna:1"], on: day, in: .english)
        await copies.keep([line], as: list)
        await copies.keep(
            StopDay(isFromEndedTimetable: false, lines: [], departures: []), as: timetable)

        await copies.removeOldDays(at: .now + 13 * 24 * 3600)
        #expect(await copies.kept(timetable) != nil)
        await copies.removeOldDays(at: .now + 15 * 24 * 3600)
        #expect(await copies.kept(timetable) == nil)
        #expect(await copies.kept(list) != nil)
    }
}
