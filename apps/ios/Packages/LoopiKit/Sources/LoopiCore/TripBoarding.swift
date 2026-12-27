import Foundation

extension TripPath {
    /// The ride we can't tell whether the rider is on: from a minute before it
    /// leaves until it arrives, unless they said so or their position shows it.
    public func rideToAskAbout(at now: Date, distance: Double?, onBoard: Set<Int>) -> Part? {
        parts.first { part in
            guard part.leg.ride != nil, !onBoard.contains(part.index),
                now >= part.leg.start - TripRules.askAboutBoarding, now < part.leg.end
            else { return false }
            return distance.map { $0 <= part.start + TripRules.offRoute } ?? true
        }
    }
}
