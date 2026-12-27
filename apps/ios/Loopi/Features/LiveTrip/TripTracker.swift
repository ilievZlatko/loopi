import CoreLocation
import LoopiCore

/// Where the rider is while a trip runs, also with the phone locked. It stays in
/// memory: never stored, never logged.
@MainActor
final class TripTracker: NSObject, CLLocationManagerDelegate {
    /// Without a new position for so long we ask for one, in seconds. Shorter than
    /// the time after which one is too old.
    private static let pause: TimeInterval = 15

    private(set) var fix: RiderFix?

    /// Before the rider has to leave, a rough position is enough and saves battery.
    var isPrecise = true {
        didSet { if isPrecise != oldValue { setAccuracy() } }
    }

    private let manager = CLLocationManager()
    /// Asks once more while the other one has nothing new to say.
    private let oneTime = CLLocationManager()
    private var askedAt = Date.distantPast

    var isAllowed: Bool {
        [.authorizedWhenInUse, .authorizedAlways].contains(manager.authorizationStatus)
            && manager.accuracyAuthorization == .fullAccuracy
    }

    override init() {
        super.init()
        manager.delegate = self
        manager.activityType = .otherNavigation
        manager.pausesLocationUpdatesAutomatically = false
        manager.distanceFilter = kCLDistanceFilterNone
        oneTime.delegate = self
        oneTime.desiredAccuracy = kCLLocationAccuracyNearestTenMeters
    }

    /// Only while the app is in front: iOS doesn't let it begin in the background.
    func start() {
        setAccuracy()
        manager.allowsBackgroundLocationUpdates = true
        manager.showsBackgroundLocationIndicator = false
        manager.startUpdatingLocation()
    }

    /// iOS may send nothing while the rider stands still, and a position that isn't
    /// renewed gets too old to count: someone who waits at a stop would be lost.
    func renew(at now: Date) {
        guard isAllowed, now.timeIntervalSince(max(fix?.at ?? askedAt, askedAt)) > Self.pause
        else { return }
        askedAt = now
        oneTime.requestLocation()
    }

    func stop() {
        oneTime.stopUpdatingLocation()
        manager.stopUpdatingLocation()
        manager.allowsBackgroundLocationUpdates = false
        fix = nil
    }

    func locationManager(
        _ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]
    ) {
        guard let latest = locations.last, latest.horizontalAccuracy >= 0,
            latest.timestamp >= fix?.at ?? .distantPast
        else { return }
        fix = RiderFix(
            place: Coordinate(
                latitude: latest.coordinate.latitude, longitude: latest.coordinate.longitude),
            accuracy: latest.horizontalAccuracy, at: latest.timestamp)
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: any Error) {
        // No position now. The old one gets too old by itself.
    }

    private func setAccuracy() {
        manager.desiredAccuracy =
            isPrecise ? kCLLocationAccuracyNearestTenMeters : kCLLocationAccuracyHundredMeters
    }
}
