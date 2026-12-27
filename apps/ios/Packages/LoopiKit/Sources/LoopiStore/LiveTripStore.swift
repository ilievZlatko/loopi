import Foundation
import LoopiCore

/// Keeps the running trip on the phone, so that it goes on after iOS has closed
/// the app. `LiveTrip` leaves out where the rider is.
public struct LiveTripStore: Sendable {
    private let file: URL

    public init(folder: URL = .applicationSupportDirectory) {
        file = folder.appending(path: "trip.json")
    }

    public func read() -> LiveTrip? {
        (try? Data(contentsOf: file)).flatMap {
            try? JSONDecoder().decode(LiveTrip.self, from: $0)
        }
    }

    /// - Parameter trip: `nil` when it is over.
    public func write(_ trip: LiveTrip?) {
        guard let trip else {
            try? FileManager.default.removeItem(at: file)
            return
        }
        try? FileManager.default.createDirectory(
            at: file.deletingLastPathComponent(), withIntermediateDirectories: true)
        // Readable while the phone is locked: the trip goes on then.
        try? JSONEncoder().encode(trip).write(
            to: file, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    }
}
