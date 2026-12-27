import Foundation

/// The numbers a running trip goes by, the same on every platform
/// (`contracts/fixtures/trip/cases.json`).
enum TripRules {
    /// Farther than this from the route, a position doesn't move the trip along,
    /// and the rider is off the route. In metres.
    static let offRoute = 150.0
    /// Off the route for so long before we offer a new one, in seconds.
    static let offRouteTime: TimeInterval = 60
    /// A position less sure than this doesn't place the rider, in metres.
    static let weakFix = 75.0
    /// Nor does an older one, in seconds.
    static let staleFix: TimeInterval = 30
    /// So long before a vehicle leaves we say that it comes, in seconds.
    static let due: TimeInterval = 120
    /// So long before it leaves we ask whether the rider got on, in seconds.
    static let askAboutBoarding: TimeInterval = 60
    /// Within this of the end, the rider is there. In metres.
    static let arrived = 40.0
    /// By the clock alone, a trip ends so long after its arrival, in seconds.
    static let endsAfter: TimeInterval = 60
}
