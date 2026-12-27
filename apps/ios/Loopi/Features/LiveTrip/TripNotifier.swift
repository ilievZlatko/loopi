import Foundation
import LoopiCore
import UserNotifications

/// The trip's alerts as notifications on this phone. Each is planned by the clock
/// from the start, so it comes even when iOS has closed the app.
@MainActor
final class TripNotifier: NSObject, UNUserNotificationCenterDelegate {
    /// What a tap on one does.
    var open: () -> Void = {}
    /// Whether the rider looks at the trip already.
    var isOpen: () -> Bool = { false }

    /// A planned one waits so long after its time: a running app tells it first,
    /// and takes the planned one back.
    private static let grace: TimeInterval = 10
    nonisolated private static let prefix = "trip-"

    private let center = UNUserNotificationCenter.current()
    /// iOS can take its time to answer, so the screen never waits for it. One
    /// after the other: what is planned after a `clear()` has to stay.
    private let queue = DispatchQueue(label: "trip-notifications")
    private var planned: [TripAlert.ID: Date] = [:]
    /// Whether the app has been away and can't know what was planned.
    private var isResumed = false

    override init() {
        super.init()
        center.delegate = self
    }

    func ask() async {
        _ = try? await center.requestAuthorization(options: [.alert, .sound])
    }

    func start(isResumed: Bool) {
        clear()
        self.isResumed = isResumed
    }

    func clear() {
        planned = [:]
        // Only trips plan any.
        queue.async {
            UNUserNotificationCenter.current().removeAllPendingNotificationRequests()
        }
    }

    /// Plans those that lie ahead, and moves those whose time has changed.
    func plan(_ alerts: [(alert: TripAlert, words: TripWords)], at now: Date) {
        let ids = Set(alerts.map(\.alert.id))
        cancel(planned.keys.filter { !ids.contains($0) && planned[$0].map { $0 > now } ?? false })
        for (alert, words) in alerts {
            let time = alert.due + Self.grace
            if let old = planned[alert.id], abs(old.timeIntervalSince(time)) < 5 { continue }
            planned[alert.id] = time
            add(words, id: alert.id, after: max(1, time.timeIntervalSince(now)))
        }
    }

    /// Whether a planned one has already told it.
    func hasTold(_ alert: TripAlert, at now: Date) -> Bool {
        if let time = planned[alert.id] { return time <= now }
        return isResumed && alert.due + Self.grace <= now
    }

    /// Takes the planned one back.
    func cancel(_ ids: [TripAlert.ID]) {
        guard !ids.isEmpty else { return }
        for id in ids { planned[id] = nil }
        queue.async {
            UNUserNotificationCenter.current().removePendingNotificationRequests(
                withIdentifiers: ids.map { Self.prefix + $0 })
        }
    }

    func tell(_ words: TripWords, id: TripAlert.ID) {
        add(words, id: id, after: nil)
    }

    private func add(_ words: TripWords, id: TripAlert.ID, after seconds: TimeInterval?) {
        let title = String(localized: words.title)
        let text = String(localized: words.text)
        queue.async {
            let content = UNMutableNotificationContent()
            content.title = title
            content.body = text
            content.sound = .default
            UNUserNotificationCenter.current().add(
                UNNotificationRequest(
                    identifier: Self.prefix + id, content: content,
                    trigger: seconds.map {
                        UNTimeIntervalNotificationTrigger(timeInterval: $0, repeats: false)
                    }))
        }
    }

    func userNotificationCenter(
        _ center: UNUserNotificationCenter, willPresent notification: UNNotification
    ) async -> UNNotificationPresentationOptions {
        isOpen() ? .sound : [.banner, .sound]
    }

    func userNotificationCenter(
        _ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse
    ) async {
        open()
    }
}
