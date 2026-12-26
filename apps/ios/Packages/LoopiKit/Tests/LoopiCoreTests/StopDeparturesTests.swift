import Foundation
import LoopiCore
import Testing

struct StopDeparturesTests {
    @Test func leavesOutWhatHasLeft() {
        let answer = answer([.sample(line: "9", in: 6), .sample(line: "17", in: 2)])
        #expect(answer.current(at: .sampleNow + 180).departures.map(\.line) == ["9"])
    }

    @Test func stopsCallingAnOldTimeLive() {
        let answer = answer([.sample(in: 6, scheduledIn: 4, seenAt: .sampleNow)])
        let departure = answer.current(at: .sampleNow + 91).departures.first
        #expect(departure?.certainty == .scheduled)
        #expect(departure?.minutesLeft(at: .sampleNow) == 4)
    }

    @Test func runsOutOnlyOfWhatItHad() {
        #expect(answer([.sample(in: 2)]).hasRunOut(at: .sampleNow + 300))
        #expect(!answer([.sample(in: 2)]).hasRunOut(at: .sampleNow))
        #expect(!answer([]).hasRunOut(at: .sampleNow + 300))
    }

    @Test func goesByTheKeptTimetableWithoutTheAPI() {
        let midnight = Departure.sample(line: "N1", in: 60, .scheduled)
        let today = StopDay(
            isFromEndedTimetable: false, lines: [],
            departures: [.sample(line: "9", in: -5, .scheduled), midnight])
        let tomorrow = StopDay(
            isFromEndedTimetable: false, lines: [],
            departures: [midnight, .sample(line: "17", in: 400, .scheduled)])
        let kept = StopDepartures(timetable: [tomorrow, today], keptAt: .sampleNow - 3600)
        #expect(kept?.at == .sampleNow - 3600)
        #expect(kept?.current(at: .sampleNow).departures.map(\.line) == ["N1", "17"])
        #expect(StopDepartures(timetable: [], keptAt: .sampleNow) == nil)
    }

    @Test func mergesTheListsOfOnePole() {
        let tram = answer([.sample(line: "20", in: 1), .sample(line: "22", in: 9)])
        let night = StopDepartures(
            at: .sampleNow - 5, isFromEndedTimetable: true,
            departures: [.sample(line: "N2", in: 4)])
        let both = StopDepartures(merging: [tram, night])
        #expect(both?.departures.map(\.line) == ["20", "N2", "22"])
        #expect(both?.at == .sampleNow - 5)
        #expect(both?.isFromEndedTimetable == true)
        #expect(StopDepartures(merging: []) == nil)
    }

    private func answer(_ departures: [Departure]) -> StopDepartures {
        StopDepartures(at: .sampleNow, isFromEndedTimetable: false, departures: departures)
    }
}
