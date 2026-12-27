import Foundation
import Testing

@testable import LoopiCore

struct TripGlanceTests {
    private let plan = TripCases.journey

    private func trip(startedAt minute: Double) -> LiveTrip {
        let end = TripPlace(kind: .stop, name: "Opera", location: plan.legs[3].path.points[1])
        return LiveTrip(
            trip: Trip(to: .place(end)), city: .sample, plan: plan, isFromEndedTimetable: false,
            startedAt: plan.start + minute * 60)
    }

    private func glance(at minute: Double, isNext: Bool = false) -> TripGlance {
        TripGlance(
            trip(startedAt: -20).moment(at: plan.start + minute * 60), to: "Home", in: .sample,
            isNext: isNext)
    }

    @Test func `says what each step is about`() {
        let leave = glance(at: -10)
        #expect(leave.kind == .leave)
        #expect(leave.minutes == 10)
        #expect(leave.line == "31")

        let walk = glance(at: 2)
        #expect(walk.kind == .walk)
        #expect(walk.place == "Kozirkata")
        #expect(walk.minutes == 3)
        #expect(walk.leaves == plan.rides[0].start)

        let wait = glance(at: 6)
        #expect(wait.kind == .wait)
        #expect(wait.minutes == 2)

        let ride = glance(at: 10.1)
        #expect(ride.kind == .ride)
        #expect(ride.place == "Pametnika")
        #expect(ride.nextStop == "Stop 1")
        #expect(ride.stopsLeft == 3)
        #expect(ride.until == plan.rides[0].end)
        #expect(ride.certainty == .scheduled)
        #expect(glance(at: 15, isNext: true).kind == .getOffNext)

        let last = glance(at: 31)
        #expect(last.kind == .walk)
        #expect(last.place == nil)
        #expect(last.line == nil)
        #expect(glance(at: 33).kind == .arrived)
    }

    @Test func `says when the vehicle has gone without the rider`() {
        #expect(!glance(at: 2).hasLeft)

        let ride = plan.rides[0]
        let now = ride.start + 3 * 60
        let atHome = RiderFix(place: plan.legs[0].path.points[0], accuracy: 10, at: now)
        let late = TripGlance(
            trip(startedAt: -20).moment(at: now, fix: atHome), to: "Home", in: .sample,
            isNext: false)
        #expect(late.kind == .walk)
        #expect(late.line == ride.line)
        #expect(late.leaves == ride.start)
        #expect(late.hasLeft)
    }

    /// iOS refuses a Live Activity with more than 4 KB.
    @Test func `is small`() throws {
        #expect(try JSONEncoder().encode(glance(at: 10)).count < 1000)
    }

    @Test func `a played trip runs faster and never jumps`() {
        var played = SimulatedTrip(plan, speed: 5, at: .sampleNow)
        #expect(played.time(at: .sampleNow) == plan.start - 30)
        #expect(played.time(at: .sampleNow + 60) == plan.start + 270)
        played.change(speed: 20, at: .sampleNow + 60)
        #expect(played.time(at: .sampleNow + 60) == plan.start + 270)
        #expect(played.time(at: .sampleNow + 61) == plan.start + 290)
        let fix = played.fix(on: plan, at: .sampleNow + 60)
        #expect(fix?.isUsable(at: plan.start + 270) == true)
    }
}
