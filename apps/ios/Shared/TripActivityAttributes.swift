import ActivityKit
import Foundation
import LoopiCore

/// The running trip in the Dynamic Island, on the Lock Screen and on the Watch.
nonisolated struct TripActivityAttributes: ActivityAttributes {
    /// Under 4 KB, and never where the rider is.
    struct ContentState: Codable, Hashable {
        let trip: TripGlance
        /// When the app last wrote. Nobody writes any more when iOS has stopped it.
        let sentAt: Date
    }
}
