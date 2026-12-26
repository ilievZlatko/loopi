import Foundation
import LoopiCore
import Observation

/// The rider's own lines, stops and places, kept on this phone. No account
/// needed; with one, `changes` says what the account has to hear about.
@MainActor @Observable
public final class SavedStore {
    public private(set) var items: SavedItems

    private var link: AccountLink?
    private let file: URL
    private let linkFile: URL

    /// - Parameter folder: Where to keep them. They are part of the phone's backup.
    public init(folder: URL = .applicationSupportDirectory) {
        file = folder.appending(path: "saved.json")
        linkFile = folder.appending(path: "account.json")
        items = Self.read(file)
        link = (try? Data(contentsOf: linkFile)).flatMap {
            try? JSONDecoder().decode(AccountLink.self, from: $0)
        }
    }

    /// Changes them and writes them down.
    public func change(_ change: (inout SavedItems) -> Void) {
        var changed = items
        change(&changed)
        guard changed != items else { return }
        items = changed
        write(items, to: file)
    }

    // MARK: The account

    /// Whose account the items belong to.
    public var riderID: Rider.ID? { link?.riderID }

    /// What the rider changed here since the account answered. `nil` before its
    /// first answer.
    public var changes: SavedChanges? {
        link?.last.map { items.changes(since: $0) }
    }

    /// The same account as before goes on where it stopped.
    public func link(to rider: Rider.ID) {
        guard link?.riderID != rider else { return }
        setLink(AccountLink(riderID: rider))
    }

    /// The items stay: they are the phone's.
    public func unlink() {
        setLink(nil)
    }

    /// Takes over what the account answered.
    /// - Parameters:
    ///   - sent: The items when we asked.
    ///   - known: The lines and stops that are new here.
    public func take(_ account: AccountItems, sent: SavedItems, known: KnownItems) {
        guard let link else { return }
        let isFirst = link.last == nil
        var last = AccountItems()
        change { items in
            if isFirst { items.makeRoom(for: account) }
            last = items.take(account, sent: isFirst ? SavedItems() : sent, known: known)
        }
        // After the items: if the app ends in between, the next time does the
        // same again.
        setLink(AccountLink(riderID: link.riderID, last: last))
    }

    private func setLink(_ link: AccountLink?) {
        guard link != self.link else { return }
        self.link = link
        if let link {
            write(link, to: linkFile)
        } else {
            try? FileManager.default.removeItem(at: linkFile)
        }
    }

    private func write(_ value: some Encodable, to file: URL) {
        try? FileManager.default.createDirectory(
            at: file.deletingLastPathComponent(), withIntermediateDirectories: true)
        try? JSONEncoder().encode(value).write(to: file, options: .atomic)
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
