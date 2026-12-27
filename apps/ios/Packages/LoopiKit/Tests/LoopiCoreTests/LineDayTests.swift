import Foundation
import LoopiCore
import Testing

struct LineDayTests {
    @Test func leavesOutWhatHasLeftAndOldNews() {
        let stop = LineStop(
            stop: Stop(id: "a", name: "A", location: .metres(0, 0)), first: nil, last: nil,
            next: [time(1, scheduledIn: 0, .live), time(9, scheduledIn: 6, .live)])
        let now = Date.sampleNow

        #expect(stop.next(at: now, askedAt: now).map(\.certainty) == [.live, .live])
        #expect(stop.next(at: now + 120, askedAt: now + 100).map(\.time) == [now + 540])
        // Ten minutes offline: only the timetable's word is left.
        let later = stop.next(at: now + 300, askedAt: now - 600)
        #expect(later.map(\.certainty) == [.scheduled])
        #expect(later.map(\.time) == [now + 360])
    }

    @Test func knowsWhetherAnythingIsStillToCome() {
        let stop = LineStop(
            stop: Stop(id: "a", name: "A", location: .metres(0, 0)), first: nil, last: nil,
            next: [time(9, scheduledIn: 9, .scheduled)])
        let direction = LineDirection(
            id: 0, destination: "", stops: [stop], route: RoutePath([]), runs: true)
        let line = LineDay(
            line: Line(id: "varna:17", name: "17", mode: .bus, from: "", to: "", isLive: false),
            isFromEndedTimetable: false, directions: [direction], askedAt: .sampleNow)

        #expect(line.hasNext(at: .sampleNow, on: direction))
        #expect(!line.hasNext(at: .sampleNow + 3600, on: direction))
    }

    @Test func findsTheRidersStop() {
        let direction = LineDirection(
            id: 1, destination: "C",
            stops: [0, 600, 1200].map {
                LineStop(
                    stop: Stop(id: "\($0)", name: "", location: .metres(Double($0), 0)),
                    first: nil, last: nil, next: [])
            }, route: RoutePath([]), runs: true)
        #expect(direction.stop(near: .metres(500, 100))?.stop.id == "600")
        // Not the last one, where everybody gets off.
        #expect(direction.stop(near: .metres(1200, 0))?.stop.id == "600")
        #expect(direction.stop(near: .metres(9000, 0)) == nil)
    }

    @Test func `knows which way a vehicle at the rider's pole goes`() {
        func way(_ id: Int, to destination: String, pole: String, trip: String) -> LineDirection {
            LineDirection(
                id: id, destination: destination,
                stops: [
                    LineStop(
                        stop: Stop(id: pole, name: "Museum", location: .metres(0, 0)),
                        first: nil, last: nil,
                        next: [
                            .init(
                                tripID: trip, time: .sampleNow, scheduledTime: .sampleNow,
                                certainty: .scheduled)
                        ])
                ], route: RoutePath([]), runs: true)
        }
        let line = LineDay(
            line: Line(id: "sofia:9", name: "9", mode: .bus, from: "", to: "", isLive: false),
            isFromEndedTimetable: false,
            directions: [
                way(0, to: "North", pole: "a", trip: "1"),
                way(1, to: "South", pole: "b", trip: "2"),
            ], askedAt: .sampleNow)
        func leaving(_ trip: String, to destination: String) -> Departure {
            Departure(
                tripID: trip, lineID: "sofia:9", line: "9", mode: .bus, destination: destination,
                time: .sampleNow, scheduledTime: .sampleNow, certainty: .scheduled, seenAt: nil)
        }

        #expect(line.direction(of: leaving("2", to: "?"), at: ["a", "b"])?.id == 1)
        #expect(line.direction(of: leaving("7", to: "South"), at: ["a", "b"])?.id == 1)
        #expect(line.direction(of: leaving("2", to: "South"), at: ["a"])?.id == 0)
        #expect(line.direction(of: leaving("2", to: "South"), at: ["c"]) == nil)
        // The same pole, under each of its ids.
        let pole = Stop(id: "x", name: "Museum", location: .metres(3, 0))
        #expect(line.poleIDs(of: pole) == ["a", "b"])
        #expect(line.poleIDs(of: Stop(id: "y", name: "Museum", location: .metres(80, 0))) == [])
    }

    private func time(_ minutes: Double, scheduledIn: Double, _ certainty: Certainty)
        -> LineStop.Time
    {
        .init(
            tripID: "\(minutes)", time: .sampleNow + minutes * 60,
            scheduledTime: .sampleNow + scheduledIn * 60, certainty: certainty)
    }
}
