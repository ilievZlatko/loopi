import Foundation
import LoopiCore
import Observation

/// The rider's last places to go to, kept on this phone and nowhere else.
@MainActor @Observable
public final class RecentStore {
    public private(set) var items: RecentPlaces

    private let file: URL

    /// - Parameter folder: Where to keep them.
    public init(folder: URL = .applicationSupportDirectory) {
        file = folder.appending(path: "recent.json")
        // One that this version can't read is no loss.
        items =
            (try? Data(contentsOf: file)).flatMap {
                try? JSONDecoder().decode(RecentPlaces.self, from: $0)
            } ?? RecentPlaces()
    }

    /// Changes them and writes them down.
    public func change(_ change: (inout RecentPlaces) -> Void) {
        var changed = items
        change(&changed)
        guard changed != items else { return }
        items = changed
        try? FileManager.default.createDirectory(
            at: file.deletingLastPathComponent(), withIntermediateDirectories: true)
        try? JSONEncoder().encode(changed).write(to: file, options: .atomic)
    }
}
