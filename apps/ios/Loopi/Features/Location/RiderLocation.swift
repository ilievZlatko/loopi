import CoreLocation
import LoopiCore
import Observation

/// Where the rider is, while a screen that needs it is open. It stays in
/// memory: never stored, never logged.
@MainActor @Observable
final class RiderLocation {
    enum Access {
        case notAsked, denied, allowed
    }

    private(set) var access: Access
    /// `nil` when the phone doesn't know it well enough to find the nearest stop.
    private(set) var position: Coordinate?
    /// The same with every step, to draw the rider on a map.
    private(set) var exactPosition: Coordinate?
    /// Whether it's worth waiting for a first position.
    private(set) var isLooking: Bool

    /// Smaller steps than this don't change what is near, in metres.
    private static let step = 30.0
    /// A position less sure than this could name the wrong stop, in metres.
    private static let leastAccuracy = 300.0
    private static let patience = Duration.seconds(4)

    private let manager = CLLocationManager()

    init() {
        let access = Access(manager.authorizationStatus)
        self.access = access
        isLooking = access == .allowed
    }

    /// Shows the system's question. Once answered, it is never shown again.
    func ask() async {
        let session = CLServiceSession(authorization: .whenInUse)
        do {
            for try await _ in session.diagnostics
            where manager.authorizationStatus != .notDetermined {
                break
            }
        } catch {
            // The screen went away. It reads the answer when it comes back.
        }
        readAccess()
    }

    /// Keeps the position up to date until the task is cancelled. Start it again
    /// when `access` changes.
    func follow() async {
        readAccess()
        guard access == .allowed else { return }
        let waiting = Task {
            try await Task.sleep(for: Self.patience)
            isLooking = false
        }
        defer { waiting.cancel() }
        do {
            for try await update in CLLocationUpdate.liveUpdates() {
                if update.authorizationDenied { return readAccess() }
                if let location = update.location { take(location) }
            }
        } catch {
            isLooking = false
        }
    }

    private func take(_ location: CLLocation) {
        guard (0...Self.leastAccuracy).contains(location.horizontalAccuracy) else { return }
        let latest = Coordinate(
            latitude: location.coordinate.latitude, longitude: location.coordinate.longitude)
        exactPosition = latest
        if position.map({ $0.metres(to: latest) >= Self.step }) ?? true { position = latest }
        isLooking = false
    }

    private func readAccess() {
        let latest = Access(manager.authorizationStatus)
        guard latest != access else { return }
        access = latest
        isLooking = latest == .allowed
        if latest != .allowed {
            position = nil
            exactPosition = nil
        }
    }
}

extension RiderLocation.Access {
    init(_ status: CLAuthorizationStatus) {
        self =
            switch status {
            case .notDetermined: .notAsked
            case .authorizedAlways, .authorizedWhenInUse: .allowed
            default: .denied
            }
    }
}
