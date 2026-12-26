import Foundation
import Testing

@testable import LoopiCore

struct NearbyDeparturesTests {
    private let answer = NearbyDepartures(
        cityID: "varna", at: .sampleNow, isFromEndedTimetable: false,
        stops: [
            .sample("night", metres: 40, [.sample(in: 300, .scheduled)]),
            .sample("rare", metres: 60, [.sample(in: 55, .scheduled)]),
            .sample("day", metres: 90, [.sample(in: 5, .scheduled)]),
            .sample("far", metres: 300, [.sample(in: 1, .scheduled)]),
        ])

    @Test func `shows the nearest stop where something leaves soon`() {
        #expect(answer.stop(chosen: nil, at: .sampleNow)?.id == "day")
    }

    @Test func `else the nearest where something leaves within the hour`() {
        #expect(answer.stop(chosen: nil, at: .sampleNow - 12 * 60)?.id == "day")
        #expect(answer.stop(chosen: nil, at: .sampleNow - 70 * 60)?.id == "night")
    }

    @Test func `doesn't send the rider far for it`() {
        let answer = NearbyDepartures(
            cityID: "varna", at: .sampleNow, isFromEndedTimetable: false,
            stops: [
                .sample("near", metres: 40, [.sample(in: 40, .scheduled)]),
                .sample("far", metres: 291, [.sample(in: 1, .scheduled)]),
            ])
        #expect(answer.stop(chosen: nil, at: .sampleNow)?.id == "near")
    }

    @Test func `not knowing what comes next isn't the same as nothing`() {
        let answer = NearbyDepartures(
            cityID: "varna", at: .sampleNow, isFromEndedTimetable: false,
            stops: [
                .sample("busy", metres: 40, [.sample(in: 5, .scheduled)]),
                .sample("closed", metres: 60, []),
            ])
        #expect(!answer.hasRunOut(at: "busy", now: .sampleNow))
        #expect(answer.hasRunOut(at: "busy", now: .sampleNow + 6 * 60))
        #expect(!answer.hasRunOut(at: "closed", now: .sampleNow + 6 * 60))
    }

    @Test func `the rider's choice wins while it is near`() {
        #expect(answer.stop(chosen: "far", at: .sampleNow)?.id == "far")
        #expect(answer.stop(chosen: "gone", at: .sampleNow)?.id == "day")
    }

    @Test func `at night it shows the nearest`() {
        #expect(answer.stop(chosen: nil, at: .sampleNow - 70 * 60)?.id == "night")
        #expect(
            NearbyDepartures(
                cityID: "varna", at: .sampleNow, isFromEndedTimetable: false, stops: []
            ).stop(chosen: nil, at: .sampleNow) == nil)
    }

    @Test(arguments: [(0.0, 1), (57, 1), (58, 2), (180, 4), (500, 9)])
    func `a walk takes a little longer than the straight line`(metres: Double, minutes: Int) {
        #expect(NearbyStop.sample("a", metres: metres, []).walkingMinutes == minutes)
    }

    @Test func `names every destination once`() {
        let stop = NearbyStop.sample(
            "a", metres: 10,
            [
                .sample(to: "Vinitsa", in: 1), .sample(to: "Mladost", in: 2),
                .sample(to: "Vinitsa", in: 3),
            ])
        #expect(stop.destinations == ["Vinitsa", "Mladost"])
    }

    @Test func `measures how far apart two points are`() {
        let cathedral = Coordinate(latitude: 43.20482, longitude: 27.90988)
        let station = Coordinate(latitude: 43.1979, longitude: 27.9123)
        #expect(abs(cathedral.metres(to: station) - 794) < 5)
        #expect(cathedral.metres(to: cathedral) == 0)
    }
}
