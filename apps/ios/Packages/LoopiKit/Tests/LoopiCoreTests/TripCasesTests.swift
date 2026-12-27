import Foundation
import Testing

@testable import LoopiCore

/// The shared test cases of the trip engine.
struct TripCasesTests {
    private let cases = TripCases.all
    private let journey = TripCases.journey
    private var path: TripPath { TripPath(journey) }

    private func isClose(_ first: Double?, _ second: Double?, by most: Double = 1) -> Bool {
        guard let first, let second else { return first == nil && second == nil }
        return abs(first - second) <= most
    }

    private func isClose(_ first: Date?, _ second: Date?) -> Bool {
        isClose(first?.timeIntervalSince1970, second?.timeIntervalSince1970)
    }

    /// The cases call one alert differently.
    private func key(_ id: String) -> String {
        id.replacing("getOffNext-", with: "getOff-")
    }

    private func told(_ keys: [String]) -> Set<String> {
        Set(keys.map { $0.replacing("getOff-", with: "getOffNext-") })
    }

    @Test func `goes by the same numbers`() {
        #expect(cases.rules["snapMeters"] == TripRules.offRoute)
        #expect(cases.rules["offRouteMeters"] == TripRules.offRoute)
        #expect(cases.rules["offRouteSeconds"] == TripRules.offRouteTime)
        #expect(cases.rules["weakFixMeters"] == TripRules.weakFix)
        #expect(cases.rules["staleFixSeconds"] == TripRules.staleFix)
        #expect(cases.rules["busDueSeconds"] == TripRules.due)
        #expect(cases.rules["askAboutBoardingSeconds"] == TripRules.askAboutBoarding)
        #expect(cases.rules["arrivedMeters"] == TripRules.arrived)
        #expect(cases.rules["endsAfterArrivalSeconds"] == TripRules.endsAfter)
        #expect(cases.rules.count == 9)
    }

    @Test func `measures the way`() {
        #expect(path.parts.count == cases.legs.count)
        for (part, expected) in zip(path.parts, cases.legs) {
            #expect(isClose(part.start, expected.start))
            #expect(isClose(part.length, expected.length))
        }
        for one in cases.scheduledDistance {
            #expect(isClose(path.distance(at: one.now), one.distance), "\(one.why)")
        }
        for one in cases.pointAt {
            let place = path.place(at: one.distance)
            let expected = Coordinate(latitude: one.lat, longitude: one.lon)
            #expect(place.map { $0.metres(to: expected) < 1 } == true)
        }
    }

    @Test func `places the rider on the way`() {
        for one in cases.position {
            let place = Coordinate(latitude: one.lat, longitude: one.lon)
            #expect(isClose(path.nearest(to: place)?.away, one.metersOff), "\(one.why)")
            #expect(isClose(path.distance(of: place), one.distance), "\(one.why)")
        }
    }

    @Test func `knows the stops ahead`() {
        for one in cases.rideStops {
            let stops = path.stops(of: path.parts[one.leg])
            #expect(stops.map(\.stop.name) == one.stops.map(\.name))
            for (stop, expected) in zip(stops, one.stops) {
                #expect(isClose(stop.distance, expected.distance))
            }
        }
        for one in cases.nextStop {
            let part = path.part(at: one.distance)
            let ahead = part.map { path.stops(of: $0).filter { $0.distance > one.distance } } ?? []
            #expect(ahead.first?.stop.name == one.next?.name)
            #expect(ahead.count == one.next?.stopsLeft ?? 0)
            if let next = one.next { #expect(part?.index == next.leg) }
        }
    }

    @Test func `knows the step`() {
        for one in cases.currentStep {
            let step = journey.step(at: one.now)
            let minutes = step.end.map {
                Int(($0.timeIntervalSince(one.now) / 60).rounded(.up))
            }
            #expect(minutes == one.step.minutes)
            switch step {
            case .walk(_, let next):
                #expect(one.step.kind == "walk")
                #expect(next?.from.name == one.step.to)
                #expect((next == nil) == one.step.last)
            case .wait(let ride):
                #expect(one.step.kind == "board")
                #expect(ride.from.name == one.step.stop)
                #expect(isClose(ride.start, one.step.departs))
            case .ride(let ride):
                #expect(one.step.kind == "ride")
                #expect(ride.to.name == one.step.stop)
            case .arrived:
                #expect(one.step.kind == "arrived")
            case .leave:
                Issue.record("Not by the clock alone")
            }
        }
        for one in cases.tripOver {
            #expect(journey.isOver(at: one.now) == one.over)
        }
    }

    @Test func `knows what to tell and when`() {
        let alerts = path.alerts()
        #expect(alerts.map { key($0.id) } == cases.alerts.map(\.key))
        for (alert, expected) in zip(alerts, cases.alerts) {
            #expect(alert.kind.rawValue == expected.kind)
            #expect(alert.leg == expected.leg)
            #expect(alert.stop?.name == expected.stop)
            #expect(isClose(alert.due, expected.due))
            #expect(isClose(alert.until, expected.until))
            #expect(isClose(alert.from, expected.fromDistance))
            #expect(isClose(alert.past, expected.pastDistance))
        }
        for one in cases.dueAlerts {
            let due = alerts.due(at: one.now, distance: one.distance, told: told(one.shown))
            #expect(due.map { key($0.id) } == one.due, "\(one.why)")
        }
        for one in cases.upcomingAlerts {
            #expect(alerts.ahead(of: one.now).map { key($0.id) } == one.keys)
        }
    }

    @Test func `asks whether the rider got on`() {
        for one in cases.boarding {
            let part = path.rideToAskAbout(
                at: one.now, distance: one.distance, onBoard: Set(one.boarded))
            #expect(part?.index == one.askAboutLeg, "\(one.why)")
        }
    }

    @Test func `doubts weak and old positions`() {
        for one in cases.fixes {
            let fix = RiderFix(
                place: Coordinate(latitude: 43.2, longitude: 27.9), accuracy: one.accuracyMeters,
                at: one.ageSeconds.map { .sampleNow - $0 })
            #expect(fix.isUsable(at: .sampleNow) == one.usable, "\(one.why)")
        }
    }

    @Test func `notices when the rider leaves the route`() {
        for one in cases.offRoute {
            var watch = OffRouteWatch()
            for step in one.steps {
                let now = Date.sampleNow + step.second
                watch.note(metresOff: step.metersOff, at: now)
                if step.riderSays == "keepGoing" { watch.keepGoing() }
                #expect(
                    watch.offersNewRoute(at: now) == step.offerNewRoute,
                    "\(one.why), \(step.second)")
            }
        }
    }

    @Test func `tells how it went`() {
        for one in cases.arrival {
            let summary = TripSummary(journey, arrivedAt: one.arrivedAt)
            #expect(summary.seconds == one.tripSeconds)
            #expect(summary.minutesEarly == one.minutesEarly)
            #expect(summary.rideMetres == one.rideMeters)
            #expect(summary.walkMetres == one.walkMeters)
        }
    }
}
