import ActivityKit
import Foundation
import LoopiCore

/// Writes the running trip to the Dynamic Island and the Lock Screen. The app has
/// to: a Live Activity can't use the network or the location.
@MainActor
final class TripActivity {
    typealias State = TripActivityAttributes.ContentState

    /// Without news for so long, it says that its times are the timetable's.
    private static let fresh: TimeInterval = 120
    /// It hears from us at least so often, in seconds.
    private static let pause: TimeInterval = 45
    /// The bar alone moves no more often than this, in seconds.
    private static let step: TimeInterval = 10
    private static let staysAfterEnd: TimeInterval = 60

    private var activity: Activity<TripActivityAttributes>?
    private var sent: State?
    /// One after the other, or an old one could win.
    private var writing: Task<Void, Never>?

    /// Whether the rider sees it: they can switch it off or swipe it away.
    var isShown: Bool {
        guard let activity else { return false }
        return activity.activityState == .active || activity.activityState == .stale
    }

    /// Goes on with the one from before iOS closed the app.
    func resume() {
        activity = Activity<TripActivityAttributes>.activities.first
    }

    func start(_ trip: TripGlance) {
        endAll()
        let state = State(trip: trip, sentAt: .now)
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { return }
        activity = try? Activity.request(
            attributes: TripActivityAttributes(), content: content(state))
        sent = state
    }

    func update(_ trip: TripGlance) {
        guard isShown, isWorthIt(trip) else { return }
        write(State(trip: trip, sentAt: .now), alert: nil)
    }

    /// With a sound and a tap. It opens the island and lights the screen.
    func tell(_ words: TripWords, with trip: TripGlance) {
        write(
            State(trip: trip, sentAt: .now),
            alert: AlertConfiguration(title: words.title, body: words.text, sound: .default))
    }

    /// Shows for a minute more that the rider is there.
    func arrive(_ trip: TripGlance) {
        guard let activity else { return }
        let content = content(State(trip: trip, sentAt: .now), isLast: true)
        finish(activity, with: content, after: .after(.now + Self.staysAfterEnd))
    }

    func endAll() {
        for old in Activity<TripActivityAttributes>.activities {
            finish(old, with: nil, after: .immediate)
        }
    }

    private func finish(
        _ activity: Activity<TripActivityAttributes>, with content: ActivityContent<State>?,
        after policy: ActivityUIDismissalPolicy
    ) {
        let before = writing
        let id = activity.id
        writing = Task {
            await before?.value
            await Self.end(id, with: content, after: policy)
        }
        self.activity = nil
        sent = nil
    }

    private func isWorthIt(_ trip: TripGlance) -> Bool {
        guard let sent else { return true }
        let age = Date.now.timeIntervalSince(sent.sentAt)
        guard sent.trip != trip else { return age >= Self.pause }
        return age >= Self.step || !sent.trip.isSame(as: trip)
    }

    private func write(_ state: State, alert: AlertConfiguration?) {
        guard let activity else { return }
        sent = state
        let content = content(state)
        let before = writing
        let id = activity.id
        writing = Task {
            await before?.value
            await Self.update(id, with: content, alert: alert)
        }
    }

    // An activity can't leave the actor it was read on, so these read it again.

    nonisolated private static func update(
        _ id: String, with content: ActivityContent<State>, alert: AlertConfiguration?
    ) async {
        await Activity<TripActivityAttributes>.activities.first { $0.id == id }?
            .update(content, alertConfiguration: alert)
    }

    nonisolated private static func end(
        _ id: String, with content: ActivityContent<State>?, after policy: ActivityUIDismissalPolicy
    ) async {
        await Activity<TripActivityAttributes>.activities.first { $0.id == id }?
            .end(content, dismissalPolicy: policy)
    }

    private func content(_ state: State, isLast: Bool = false) -> ActivityContent<State> {
        ActivityContent(state: state, staleDate: isLast ? nil : state.sentAt + Self.fresh)
    }
}
