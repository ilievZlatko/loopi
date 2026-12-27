import Foundation
import LoopiAPI
import LoopiCore
import LoopiStore
import Observation
import UIKit

/// The trip the rider is making. It goes on when its screen is closed, when the
/// phone is locked, and after iOS has closed the app.
@MainActor @Observable
final class TripModel {
    /// Why another way is needed.
    enum Replan: Hashable {
        case missed(JourneyRide)
        case offRoute(Coordinate)
    }

    struct Arrival {
        let trip: Trip
        let journey: Journey
        let city: City
        let at: Date
        let summary: TripSummary
    }

    private(set) var live: LiveTrip?
    /// What is true now. There is one whenever a trip runs.
    private(set) var moment: TripMoment?
    /// Until the rider has seen that they are there.
    private(set) var arrival: Arrival?
    /// Until the rider says "Got it" or is off.
    private(set) var getOff: TripAlert?
    private(set) var replan: Replan?
    private(set) var isLocationAllowed = false
    /// Whether its screen is open, over everything.
    var isOpen = false
    #if DEBUG
        /// A trip that is only played.
        private(set) var simulated: SimulatedTrip?
    #endif

    /// Our server hears from the vehicles every 15 seconds.
    private static let newsPause = Duration.seconds(15)
    /// Rides that start later than this aren't asked about yet, in seconds.
    private static let newsAhead: TimeInterval = 60 * 60

    private let client: LoopiClient
    private let preferences: Preferences
    private let store = LiveTripStore()
    /// The trip outlives its activity when the phone restarts or the app is updated.
    private var hasLostActivity = false
    private let tracker = TripTracker()
    private let activity = TripActivity()
    private let notifier = TripNotifier()
    private var work: [Task<Void, Never>] = []

    init(client: LoopiClient, preferences: Preferences) {
        self.client = client
        self.preferences = preferences
        GotItIntent.act = { [weak self] in self?.gotIt() }
        notifier.isOpen = { [weak self] in self?.isOpen ?? false }
        notifier.open = { [weak self] in self?.open() }
        resume()
    }

    // MARK: What the rider does

    /// Goes along with the rider from now on.
    func start(
        _ journey: Journey, of trip: Trip, in city: City, isFromEndedTimetable: Bool = false
    ) {
        stop()
        arrival = nil
        let live = LiveTrip(
            trip: trip, city: city, plan: journey, isFromEndedTimetable: isFromEndedTimetable,
            startedAt: now)
        self.live = live
        store.write(live)
        tracker.start()
        notifier.start(isResumed: false)
        let moment = live.moment(at: now)
        self.moment = moment
        activity.start(glance(of: live, at: moment))
        run()
        isOpen = true
        Task { await notifier.ask() }
    }

    /// Brings its screen back.
    func open() {
        if live != nil || arrival != nil { isOpen = true }
    }

    func end() {
        stop()
        activity.endAll()
        isOpen = false
        arrival = nil
    }

    func gotIt() {
        getOff = nil
        writeActivity()
    }

    func missIt() {
        guard let ride = moment?.step.ride else { return }
        getOff = nil
        replan = .missed(ride)
        // The rest of this trip won't happen.
        notifier.clear()
    }

    func findNewRoute() {
        guard let place = tracker.fix?.place ?? moment.flatMap({ place(of: $0) }) else { return }
        replan = .offRoute(place)
    }

    func closeReplan() { replan = nil }

    func confirmBoarding() {
        guard let leg = moment?.leg else { return }
        live?.confirmBoarding(ofLeg: leg)
        store.write(live)
        tick()
    }

    func keepGoing() { live?.keepGoing() }

    func closeArrival() {
        isOpen = false
        arrival = nil
    }

    // MARK: What the screens show

    var glance: TripGlance? {
        guard let live, let moment else { return nil }
        return glance(of: live, at: moment)
    }

    /// Where the rider is, when the phone knows it now.
    var riderPlace: Coordinate? {
        guard let moment else { return nil }
        return fix.flatMap { $0.isUsable(at: moment.at) ? $0.place : nil }
    }

    var offersNewRoute: Bool {
        guard let live, let moment else { return false }
        return live.offersNewRoute(at: moment.at)
    }

    /// The trip's own time.
    var now: Date {
        #if DEBUG
            if let simulated { return simulated.time(at: .now) }
        #endif
        return .now
    }

    // MARK: How it goes on

    private var fix: RiderFix? {
        #if DEBUG
            if let simulated, let live { return simulated.fix(on: live.plan, at: .now) }
        #endif
        return tracker.fix
    }

    private var isPlayed: Bool {
        #if DEBUG
            return simulated != nil
        #else
            return false
        #endif
    }

    private func resume() {
        activity.resume()
        guard let kept = store.read(), !kept.isOver(at: kept.moment(at: .now)) else {
            store.write(nil)
            activity.endAll()
            return
        }
        live = kept
        moment = kept.moment(at: .now)
        hasLostActivity = !activity.isShown
        tracker.start()
        notifier.start(isResumed: true)
        run()
    }

    private func run() {
        work = [
            Task { [weak self] in
                while !Task.isCancelled {
                    guard let pause = self?.tickAndPause() else { return }
                    try? await Task.sleep(for: pause)
                }
            },
            Task { [weak self] in
                while !Task.isCancelled {
                    await self?.askForNews()
                    try? await Task.sleep(for: Self.newsPause)
                }
            },
        ]
    }

    private func stop() {
        for task in work { task.cancel() }
        work = []
        tracker.stop()
        notifier.clear()
        store.write(nil)
        live = nil
        moment = nil
        getOff = nil
        replan = nil
        #if DEBUG
            simulated = nil
        #endif
    }

    private func tickAndPause() -> Duration {
        tick()
        if isPlayed { return .milliseconds(500) }
        return UIApplication.shared.applicationState == .active ? .seconds(2) : .seconds(4)
    }

    private func tick() {
        guard var trip = live else { return }
        let old = moment
        let moment = trip.moment(at: now, fix: fix)
        let due = trip.take(moment)
        self.moment = moment
        live = trip
        isLocationAllowed = isPlayed || tracker.isAllowed
        if !isPlayed { tracker.renew(at: .now) }
        if case .leave(let start) = moment.step {
            tracker.isPrecise = start.timeIntervalSince(moment.at) < 5 * 60
        } else {
            tracker.isPrecise = true
        }
        if let leg = getOff?.leg, leg != moment.leg { getOff = nil }
        for alert in due { tell(alert, in: trip, at: moment) }
        if trip.isOver(at: moment) { return arrive(from: trip, at: moment) }
        plan(trip, at: moment)
        if !due.isEmpty || old?.leg != moment.leg { store.write(trip) }
        writeActivity()
    }

    private func arrive(from trip: LiveTrip, at moment: TripMoment) {
        arrival = Arrival(
            trip: trip.trip, journey: trip.plan, city: trip.city, at: moment.at,
            summary: TripSummary(trip.plan, arrivedAt: moment.at))
        var last = moment
        last.arrive()
        activity.arrive(glance(of: trip, at: last))
        stop()
    }

    // MARK: Alerts

    private func tell(_ alert: TripAlert, in trip: LiveTrip, at moment: TripMoment) {
        // They aren't on this trip any more.
        if case .missed = replan { return }
        if alert.kind == .getOffNext { getOff = alert }
        let wasTold = notifier.hasTold(alert, at: moment.at)
        notifier.cancel([alert.id])
        guard !wasTold, preferences.wants(alert.kind) else { return }
        let words = TripWords(
            alert, on: moment.journey, to: trip.trip.to.title, in: trip.city)
        if activity.isShown, UIApplication.shared.applicationState != .active {
            activity.tell(words, with: glance(of: trip, at: moment))
        } else {
            notifier.tell(words, id: alert.id)
        }
    }

    private func plan(_ trip: LiveTrip, at moment: TripMoment) {
        if case .missed = replan { return }
        // Its clock isn't the phone's.
        guard !isPlayed else { return }
        let ahead = trip.alerts(in: moment).ahead(of: moment.at)
            .filter { !trip.told.contains($0.id) && preferences.wants($0.kind) }
        notifier.plan(
            ahead.map {
                (
                    $0,
                    TripWords(
                        $0, on: moment.journey, to: trip.trip.to.title, in: trip.city)
                )
            }, at: moment.at)
    }

    // MARK: News of the vehicles

    private func askForNews() async {
        guard let trip = live, let moment, !trip.isFromEndedTimetable, !isPlayed else { return }
        let rides = moment.journey.rides.enumerated().filter { _, ride in
            ride.end > moment.at && ride.start.timeIntervalSince(moment.at) < Self.newsAhead
        }
        for (_, ride) in rides.prefix(2) {
            // Without an answer what we know gets old by itself, and says so.
            guard
                let latest = try? await client.news(
                    of: ride, by: trip.news(of: ride)?.vehicleID ?? ride.vehicleID, in: .ofTheApp),
                !Task.isCancelled, live?.startedAt == trip.startedAt
            else { continue }
            live?.hear(latest, of: ride)
        }
    }

    // MARK: Lock Screen

    private func writeActivity() {
        guard let glance else { return }
        // iOS lets one begin only while the app is in front.
        if hasLostActivity, UIApplication.shared.applicationState == .active {
            hasLostActivity = false
            activity.start(glance)
        }
        activity.update(glance)
    }

    private func glance(of trip: LiveTrip, at moment: TripMoment) -> TripGlance {
        TripGlance(moment, to: trip.trip.to.title, in: trip.city, isNext: getOff != nil)
    }

    private func place(of moment: TripMoment) -> Coordinate? {
        TripPath(moment.journey).place(at: moment.distance)
    }

    #if DEBUG
        /// Plays the trip instead of making it.
        func play(speed: Double) {
            guard let live else { return }
            if simulated == nil {
                notifier.clear()
                tracker.stop()
                simulated = SimulatedTrip(live.plan, speed: speed, at: .now)
                self.live = LiveTrip(
                    trip: live.trip, city: live.city, plan: live.plan,
                    isFromEndedTimetable: live.isFromEndedTimetable, startedAt: now)
            } else {
                simulated?.change(speed: speed, at: .now)
            }
            tick()
        }
    #endif
}
