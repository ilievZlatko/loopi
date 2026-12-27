import Foundation
import Testing

@testable import LoopiCore

/// The rider walks to Kozirkata, rides over two stops to Pametnika, changes there
/// to the next vehicle, and walks from Opera.
struct LiveTripTests {
    private let plan = TripCases.journey
    private var first: JourneyRide { plan.rides[0] }
    private var second: JourneyRide { plan.rides[1] }

    private func trip(startedAt minute: Double = 0) -> LiveTrip {
        let end = TripPlace(kind: .stop, name: "Opera", location: plan.legs[3].path.points[1])
        return LiveTrip(
            trip: Trip(to: .place(end)), city: .sample, plan: plan, isFromEndedTimetable: false,
            startedAt: at(minute))
    }

    /// So many minutes after seven, when the plan starts.
    private func at(_ minute: Double) -> Date { plan.start + minute * 60 }

    /// A good position so far along the way.
    private func fix(_ metres: Double, _ minute: Double, north: Double = 0) -> RiderFix {
        let place = TripPath(plan).place(at: metres)!
        return RiderFix(
            place: Coordinate(
                latitude: place.latitude + north / 111_320, longitude: place.longitude),
            accuracy: 10, at: at(minute))
    }

    private func vehicle(on ride: JourneyRide, _ metres: Double, _ minute: Double) -> Vehicle {
        Vehicle(
            id: "bus", tripID: ride.tripID, lineID: ride.lineID, line: ride.line, mode: .bus,
            destination: "", location: ride.path.place(at: metres), seenAt: at(minute), next: nil)
    }

    private func call(_ stop: Stop, _ minute: Double) -> VehicleRide.Call {
        VehicleRide.Call(
            stop: stop, time: at(minute), scheduledTime: at(minute), certainty: .live)
    }

    private func names(_ moment: TripMoment) -> [String] {
        moment.stopsAhead.map(\.stop.name)
    }

    // MARK: Steps

    @Test func `waits at home until it is time to leave`() {
        let trip = LiveTrip(
            trip: trip().trip, city: .sample, plan: plan, isFromEndedTimetable: false,
            startedAt: at(-20))
        #expect(trip.moment(at: at(-10)).step == .leave(at: plan.start))
        #expect(trip.moment(at: at(-10), fix: fix(0, -10)).step == .leave(at: plan.start))
        // They left early.
        guard case .walk = trip.moment(at: at(-3), fix: fix(200, -3)).step else {
            Issue.record("Not walking")
            return
        }
    }

    @Test func `follows the phone where it knows better than the clock`() {
        // The timetable has the bus at Stop 1 by now, but it stands at the first stop.
        let waiting = trip().moment(at: at(9), fix: fix(811, 9))
        #expect(waiting.source == .rider)
        #expect(names(waiting) == ["Stop 1", "Stop 2", "Pametnika"])
        // The bus is early: past the second stop.
        let early = trip().moment(at: at(13), fix: fix(2700, 13))
        #expect(names(early) == ["Pametnika"])
        #expect(early.journey.rides[0].certainty == .estimated)
        #expect(early.journey.rides[0].end < at(18))
        #expect(abs(early.progress - (2700 - 811) / 2434) < 0.01)
    }

    @Test func `goes by the clock without a good position`() {
        let weak = RiderFix(place: fix(100, 13).place, accuracy: 200, at: at(13))
        let moment = trip().moment(at: at(13), fix: weak)
        #expect(moment.source == .clock)
        #expect(!moment.isPlaceKnown)
        #expect(moment.step == .ride(moment.journey.rides[0]))
        #expect(moment.journey.rides[0].certainty == .scheduled)
        #expect(abs(moment.progress - 0.5) < 0.01)
        #expect(moment.metresOff == nil)
    }

    @Test func `is there only when the rider is`() {
        let late = trip().moment(at: at(34), fix: fix(4700, 34))
        #expect(late.step != .arrived)
        #expect(trip().moment(at: at(29), fix: fix(5260, 29)).step == .arrived)
        #expect(trip().moment(at: at(34)).step == .arrived)
    }

    // MARK: News

    @Test func `a late vehicle moves all that follows`() {
        var trip = trip()
        trip.hear(
            RideNews(start: at(11), certainty: .live, at: at(2), vehicleID: "bus"), of: first)
        let moment = trip.moment(at: at(2))
        let ride = moment.journey.rides[0]
        #expect(ride.start == at(11))
        #expect(ride.end == at(21))
        #expect(ride.certainty == .live)
        #expect(ride.minutesLate == 3)
        // The next vehicle leaves at 20.
        #expect(moment.missedChange?.tripID == second.tripID)
    }

    @Test func `the walk to a late vehicle doesn't start again`() {
        var trip = trip()
        trip.hear(RideNews(start: at(14), certainty: .live, at: at(3)), of: first)
        guard case .walk(let walk, let next) = trip.moment(at: at(3), fix: fix(400, 3)).step else {
            Issue.record("Not walking")
            return
        }
        #expect(next?.start == at(14))
        #expect(walk.end < at(7))
        trip.hear(RideNews(start: at(14), certainty: .live, at: at(8)), of: first)
        guard case .wait(let ride) = trip.moment(at: at(8), fix: fix(811, 8)).step else {
            Issue.record("Not waiting")
            return
        }
        #expect(ride.start == at(14))
    }

    @Test func `a late vehicle lets the rider leave later, until they have left`() {
        var trip = trip(startedAt: -20)
        trip.hear(RideNews(start: at(12), certainty: .live, at: at(-1)), of: first)
        let before = trip.moment(at: at(-0.5))
        #expect(before.step == .leave(at: at(4)))
        _ = trip.take(before)
        trip.hear(RideNews(start: at(8), certainty: .live, at: at(0.5)), of: first)
        _ = trip.take(trip.moment(at: at(0.5)))
        trip.hear(RideNews(start: at(12), certainty: .live, at: at(1)), of: first)
        guard case .walk(let walk, _) = trip.moment(at: at(1)).step else {
            Issue.record("Not walking")
            return
        }
        #expect(walk.start == at(0))
    }

    @Test func `old news falls back, but what has left stays late`() {
        var trip = trip()
        trip.hear(RideNews(start: at(11), certainty: .live, at: at(2)), of: first)
        #expect(trip.moment(at: at(4)).journey.rides[0].start == at(8))
        #expect(trip.moment(at: at(4)).journey.rides[0].certainty == .scheduled)
        // Heard once more after it left.
        trip.hear(RideNews(start: at(11), certainty: .live, at: at(11.2)), of: first)
        let ride = trip.moment(at: at(14)).journey.rides[0]
        #expect(ride.start == at(11))
        #expect(ride.end == at(21))
        #expect(ride.certainty == .estimated)
    }

    @Test func `the vehicle shows the way when the phone can't`() throws {
        var trip = trip()
        let latest = VehicleRide(
            vehicle: vehicle(on: first, 1000, 12),
            calls: [call(first.between[1], 14), call(first.to, 19)])
        trip.hear(try #require(RideNews(of: first, on: latest)), of: first)
        let moment = trip.moment(at: at(12.2))
        #expect(moment.source == .vehicle)
        #expect(abs(moment.distance - 1811) < 2)
        #expect(names(moment) == ["Stop 2", "Pametnika"])
        #expect(moment.stopsAhead.map(\.time) == [at(14), at(19)])
        #expect(moment.vehicle?.id == "bus")
        #expect(moment.heardAt == at(12))
        // Its place is too old, and since when is still known.
        let later = trip.moment(at: at(14))
        #expect(later.source == .clock)
        #expect(later.vehicle == nil)
        #expect(later.heardAt == at(12))
    }

    @Test func `news of another trip isn't about the ride`() {
        let other = VehicleRide(
            vehicle: vehicle(on: second, 0, 12), calls: [call(first.to, 19)])
        #expect(RideNews(of: first, on: other) == nil)
        let passed = VehicleRide(
            vehicle: vehicle(on: first, 2400, 18), calls: [call(second.to, 25)])
        #expect(RideNews(of: first, on: passed) == nil)
    }

    // MARK: Alerts

    @Test func `tells each thing once, in time`() {
        var trip = trip(startedAt: -20)
        var told: [Double: [String]] = [:]
        for minute in stride(from: -20.0, through: 33, by: 0.25) {
            let alerts = trip.take(trip.moment(at: at(minute)))
            if !alerts.isEmpty { told[minute] = alerts.map(\.id) }
        }
        #expect(told[0] == ["leave"])
        #expect(told[6] == ["busDue-1"])
        #expect(told[14.75] == ["getOffNext-1"])
        #expect(told[18] == ["busDue-2"])
        #expect(told[29] == ["getOffNext-2"])
        #expect(told[32] == ["arrived"])
        #expect(told.count == 6)
    }

    @Test func `get off next comes by the place, not the clock`() {
        var trip = trip()
        _ = trip.take(trip.moment(at: at(7)))
        // Past the second stop two minutes early.
        #expect(
            trip.take(trip.moment(at: at(12.7), fix: fix(2450, 12.7))).map(\.kind)
                == [.getOffNext])
        // Never again.
        #expect(trip.take(trip.moment(at: at(15), fix: fix(2600, 15))).isEmpty)
    }

    @Test func `a late vehicle makes the alert late too`() {
        var trip = trip()
        _ = trip.take(trip.moment(at: at(7)))
        trip.hear(RideNews(start: at(12), certainty: .live, at: at(14)), of: first)
        #expect(trip.take(trip.moment(at: at(14.8))).isEmpty)
        trip.hear(RideNews(start: at(12), certainty: .live, at: at(18.5)), of: first)
        #expect(trip.take(trip.moment(at: at(18.8))).contains { $0.id == "getOffNext-1" })
    }

    @Test func `started at the stop, there is nothing to leave for`() {
        #expect(!trip().alerts(in: trip().moment(at: at(0))).contains { $0.kind == .leave })
        var late = trip(startedAt: 7)
        #expect(late.take(late.moment(at: at(7))).isEmpty)
    }

    // MARK: What goes wrong

    @Test func `asks after the vehicle left without a sign of the rider`() {
        var trip = trip()
        #expect(!trip.moment(at: at(8)).asksAboutBoarding)
        #expect(trip.moment(at: at(9)).asksAboutBoarding)
        #expect(trip.moment(at: at(9), fix: fix(811, 9)).asksAboutBoarding)
        #expect(!trip.moment(at: at(9), fix: fix(1300, 9)).asksAboutBoarding)
        trip.confirmBoarding(ofLeg: 1)
        #expect(!trip.moment(at: at(9)).asksAboutBoarding)
    }

    @Test func `offers a new route after a minute away from it`() {
        var trip = trip()
        for second in stride(from: 0.0, through: 50, by: 10) {
            let minute = 10 + second / 60
            #expect(!trip.offersNewRoute(at: at(minute)))
            _ = trip.take(trip.moment(at: at(minute), fix: fix(1500, minute, north: 400)))
        }
        #expect(trip.offersNewRoute(at: at(11)))
        trip.keepGoing()
        #expect(!trip.offersNewRoute(at: at(11)))
    }

    @Test func `before it starts nobody is off the route`() {
        var trip = trip(startedAt: -20)
        for minute in stride(from: -20.0, to: 0, by: 0.5) {
            _ = trip.take(trip.moment(at: at(minute), fix: fix(0, minute, north: 400)))
            #expect(!trip.offersNewRoute(at: at(minute)))
        }
    }

    // MARK: Kept on the phone

    @Test func `keeps the trip but not where the rider started`() throws {
        var trip = trip()
        _ = trip.take(trip.moment(at: at(6)))
        trip.confirmBoarding(ofLeg: 1)
        let data = try JSONEncoder().encode(trip)
        let kept = try JSONDecoder().decode(LiveTrip.self, from: data)
        #expect(kept.told == ["busDue-1"])
        #expect(kept.plan.rides == plan.rides)
        #expect(kept.plan.legs[0].path.points == [first.from.location])
        #expect(kept.plan.legs[3] == plan.legs[3])
        #expect(!kept.moment(at: at(9)).asksAboutBoarding)

        // Still walking after the app was closed: far from what is left of the way.
        let walking = kept.moment(at: at(3), fix: fix(300, 3))
        #expect(walking.metresOff == nil)
        guard case .walk = walking.step else {
            Issue.record("Not walking")
            return
        }
        guard case .ride = kept.moment(at: at(13), fix: fix(2000, 13)).step else {
            Issue.record("Not riding")
            return
        }
    }
}
