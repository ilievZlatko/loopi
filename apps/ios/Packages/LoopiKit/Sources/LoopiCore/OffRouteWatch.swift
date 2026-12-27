import Foundation

/// Notices when the rider leaves the route.
public struct OffRouteWatch: Hashable, Sendable {
    /// Since when they are off it.
    private var since: Date?
    /// They said "Keep going": we don't ask again until they are back on it.
    private var isDismissed = false

    public init() {}

    /// Takes note of how far from the route the rider is, in metres. Without a
    /// good position nothing changes: a weak signal neither raises nor clears it.
    public mutating func note(metresOff: Double?, at now: Date) {
        guard let metresOff else { return }
        if metresOff <= TripRules.offRoute {
            self = OffRouteWatch()
        } else if since == nil {
            since = now
        }
    }

    public mutating func keepGoing() { isDismissed = true }

    /// Whether to offer a new route.
    public func offersNewRoute(at now: Date) -> Bool {
        guard !isDismissed, let since else { return false }
        return now.timeIntervalSince(since) >= TripRules.offRouteTime
    }
}
