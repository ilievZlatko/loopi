import Foundation
import Testing

@testable import LoopiCore

struct JourneyTests {
    private let here = Coordinate(latitude: 43.2, longitude: 27.9)

    private func walk(_ from: Double, _ to: Double, metres: Double = 200) -> JourneyLeg {
        .walk(
            JourneyWalk(
                start: .sampleNow + from * 60, end: .sampleNow + to * 60, metres: metres,
                path: RoutePath([here, here])))
    }

    private func ride(
        _ line: String, _ from: Double, _ to: Double, late: Double = 0,
        _ certainty: Certainty = .scheduled, seenAt: Date? = nil
    ) -> JourneyLeg {
        let stop = Stop(id: "varna:\(line)", name: line, location: here)
        return .ride(
            JourneyRide(
                tripID: line, lineID: line, line: line, mode: .bus, destination: "", from: stop,
                to: stop, between: [], start: .sampleNow + (from + late) * 60,
                end: .sampleNow + (to + late) * 60, scheduledStart: .sampleNow + from * 60,
                scheduledEnd: .sampleNow + to * 60, certainty: certainty, seenAt: seenAt,
                vehicleID: nil, metres: 2000, path: RoutePath([here, here])))
    }

    private func journeys(_ legs: [JourneyLeg]...) -> Journeys {
        Journeys(
            all: legs.enumerated().map { Journey(legs: $1, isBest: $0 == 0) },
            isFromEndedTimetable: false, askedAt: .sampleNow)
    }

    @Test func `knows its times and how it goes`() {
        let journey = Journey(
            legs: [walk(3, 5), ride("17", 5, 15), walk(15, 16), ride("9", 20, 25), walk(25, 28)],
            isBest: true)
        #expect(journey.minutes == 25)
        #expect(journey.changes == 1)
        #expect(journey.walkMetres == 600)
        #expect(journey.minutesToStart(at: .sampleNow) == 3)
        #expect(journey.parts.map(\.seconds) == [120, 600, 60, 240, 300, 180])
        #expect(journey.parts.map(\.kind).firstIndex(of: .wait) == 3)
    }

    @Test func `old news falls back to the timetable and moves the walks`() throws {
        let answer = journeys([
            walk(7, 9), ride("17", 5, 15, late: 4, .live), walk(19, 22),
        ])
        let fresh = try #require(answer.current(at: .sampleNow + 60).first)
        #expect(fresh.rides[0].minutesLate == 4)
        #expect(fresh.end == .sampleNow + 22 * 60)

        let old = try #require(answer.current(at: .sampleNow + 91).first)
        #expect(old.id == fresh.id)
        #expect(old.rides[0].certainty == .scheduled)
        #expect(old.rides[0].minutesLate == 0)
        #expect(old.start == .sampleNow + 3 * 60)
        #expect(old.end == .sampleNow + 18 * 60)
    }

    @Test func `a change that the timetable has no time for goes away`() {
        // The second bus is late: that is why it can be caught.
        let answer = journeys([
            ride("17", 5, 15), walk(15, 17), ride("9", 14, 25, late: 5, .live),
        ])
        #expect(answer.current(at: .sampleNow).count == 1)
        #expect(answer.current(at: .sampleNow + 91).isEmpty)
        #expect(answer.hasRunOut(at: .sampleNow + 91))
    }

    @Test func `what has left goes away but can still be opened`() {
        let answer = journeys([walk(3, 5), ride("17", 5, 15)], [walk(6, 8), ride("9", 8, 20)])
        #expect(answer.current(at: .sampleNow + 5 * 60).count == 2)
        #expect(answer.current(at: .sampleNow + 6 * 60).map(\.id) == [answer.all[1].id])
        #expect(!answer.hasRunOut(at: .sampleNow + 6 * 60))
        #expect(answer.journey(answer.all[0].id, at: .sampleNow + 6 * 60) == answer.all[0])
        #expect(answer.journey("other", at: .sampleNow) == nil)
    }

    @Test func `a way on foot waits for the rider`() throws {
        let answer = journeys([walk(0, 12, metres: 900)])
        let later = try #require(answer.current(at: .sampleNow + 10 * 60).first)
        #expect(later.minutes == 12)
        #expect(later.end == .sampleNow + 22 * 60)
        #expect(later.id == answer.all[0].id)
    }

    @Test func `sorts by what matters to the rider`() {
        let list = [
            Journey(
                legs: [walk(0, 5, metres: 400), ride("17", 5, 30), ride("9", 31, 40)],
                isBest: true),
            Journey(legs: [walk(2, 4, metres: 900), ride("4", 4, 35)], isBest: false),
            Journey(legs: [walk(6, 7, metres: 100), ride("6", 7, 60)], isBest: false),
        ]
        func lines(_ order: JourneyOrder, isToArrive: Bool = false) -> [String] {
            list.ordered(by: order, isToArrive: isToArrive).map { $0.rides[0].line }
        }
        #expect(lines(.best) == ["17", "4", "6"])
        #expect(lines(.fastest) == ["4", "17", "6"])
        #expect(lines(.fastest, isToArrive: true) == ["6", "4", "17"])
        #expect(lines(.lessWalking) == ["6", "17", "4"])
        #expect(lines(.fewerChanges) == ["4", "6", "17"])
    }
}
