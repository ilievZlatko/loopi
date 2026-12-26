import Foundation
import LoopiCore
import Observation

/// The rider's own lines, stops and places, kept on this phone. No account needed.
@MainActor @Observable
public final class SavedStore {
    public private(set) var items: SavedItems

    private let file: URL

    /// - Parameter folder: Where to keep them. They are part of the phone's backup.
    public init(folder: URL = .applicationSupportDirectory) {
        file = folder.appending(path: "saved.json")
        items = Self.read(file)
    }

    /// Changes them and writes them down.
    public func change(_ change: (inout SavedItems) -> Void) {
        var changed = items
        change(&changed)
        guard changed != items else { return }
        items = changed
        write()
    }

    private func write() {
        try? FileManager.default.createDirectory(
            at: file.deletingLastPathComponent(), withIntermediateDirectories: true)
        try? JSONEncoder().encode(items).write(to: file, options: .atomic)
    }

    private static func read(_ file: URL) -> SavedItems {
        guard let data = try? Data(contentsOf: file) else { return SavedItems() }
        if let items = try? JSONDecoder().decode(SavedItems.self, from: data) { return items }
        // Not ours to throw away: the next version may read it.
        let aside = file.appendingPathExtension("unread")
        try? FileManager.default.removeItem(at: aside)
        try? FileManager.default.moveItem(at: file, to: aside)
        return SavedItems()
    }
}
