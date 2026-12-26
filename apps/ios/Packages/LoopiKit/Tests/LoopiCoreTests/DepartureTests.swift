import Foundation
import Testing

@testable import LoopiCore

struct DepartureTests {
    @Test func `a late vehicle says how late`() {
        #expect(Departure.sample(in: 7, scheduledIn: 3).minutesLate == 4)
        #expect(Departure.sample(in: 2, scheduledIn: 3).minutesLate == 0)
        #expect(Departure.sample(in: 7, scheduledIn: 3, .scheduled).minutesLate == 0)
    }

    @Test func `a live time that is too old becomes the timetable's`() {
        let answer = NearbyDepartures.sample([
            .sample(line: "9", in: 7, scheduledIn: 5, seenAt: .sampleNow.addingTimeInterval(-30))
        ])
        let fresh = answer.current(at: .sampleNow + 60).stops[0].departures[0]
        #expect(fresh.certainty == .live)
        #expect(fresh.minutesLeft(at: .sampleNow) == 7)

        let old = answer.current(at: .sampleNow + 61).stops[0].departures[0]
        #expect(old.certainty == .scheduled)
        #expect(old.minutesLeft(at: .sampleNow) == 5)
        #expect(old.id == fresh.id)
    }

    @Test func `an estimated time without a vehicle ages with the answer`() {
        let answer = NearbyDepartures.sample([.sample(in: 7, scheduledIn: 5, .estimated)])
        #expect(answer.current(at: .sampleNow + 90).stops[0].departures[0].certainty == .estimated)
        #expect(answer.current(at: .sampleNow + 91).stops[0].departures[0].certainty == .scheduled)
    }

    @Test func `knows whether anything is live`() {
        #expect(NearbyDepartures.sample([.sample(in: 9, .scheduled), .sample(in: 7)]).hasLiveTimes)
        #expect(!NearbyDepartures.sample([.sample(in: 7, .scheduled)]).hasLiveTimes)
    }

    @Test func `what has left goes away`() {
        let answer = NearbyDepartures.sample([
            .sample(line: "9", in: 1, .scheduled), .sample(line: "17", in: 4, .scheduled),
        ])
        #expect(answer.current(at: .sampleNow + 80).stops[0].departures.map(\.line) == ["9", "17"])
        #expect(answer.current(at: .sampleNow + 91).stops[0].departures.map(\.line) == ["17"])
    }

    @Test func `the soonest stays first when a live time falls back`() {
        let answer = NearbyDepartures.sample([
            .sample(line: "9", in: 2, scheduledIn: 8), .sample(line: "17", in: 6, .scheduled),
        ])
        #expect(answer.current(at: .sampleNow + 91).stops[0].departures.map(\.line) == ["17", "9"])
    }

    @Test func `words from a newer API are safe`() {
        #expect(Certainty(named: "live") == .live)
        #expect(Certainty(named: "guessed") == .scheduled)
        #expect(VehicleMode(named: "ferry") == .other)
    }
}
