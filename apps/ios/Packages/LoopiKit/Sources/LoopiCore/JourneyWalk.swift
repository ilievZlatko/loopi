import Foundation

/// A part of a journey on foot.
public struct JourneyWalk: Hashable, Codable, Sendable {
    public let start: Date
    public let end: Date
    public let metres: Double
    /// The streets to walk through.
    public let path: RoutePath

    public init(start: Date, end: Date, metres: Double, path: RoutePath) {
        self.start = start
        self.end = end
        self.metres = metres
        self.path = path
    }

    public var seconds: TimeInterval { end.timeIntervalSince(start) }

    func moved(toStart start: Date) -> JourneyWalk {
        JourneyWalk(start: start, end: start + seconds, metres: metres, path: path)
    }

    func with(path: RoutePath) -> JourneyWalk {
        JourneyWalk(start: start, end: end, metres: metres, path: path)
    }

    func moved(toEnd end: Date) -> JourneyWalk {
        moved(toStart: end - seconds)
    }
}
