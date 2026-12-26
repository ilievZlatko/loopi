import Foundation
import LoopiCore
import LoopiStore
import Testing

@MainActor
struct SavedStoreTests {
    private let folder = URL.temporaryDirectory.appending(path: "SavedStoreTests \(UUID())")
    private let line = Line(
        id: "varna:17", name: "17", mode: .bus, from: "A", to: "B", isLive: false)

    @Test func remembersAtTheNextStart() {
        defer { try? FileManager.default.removeItem(at: folder) }
        let before = SavedStore(folder: folder)
        #expect(before.items == SavedItems())
        before.change { $0.toggle(line) }

        #expect(SavedStore(folder: folder).items.lines == [line])
    }

    @Test func putsAsideWhatItCannotRead() throws {
        defer { try? FileManager.default.removeItem(at: folder) }
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let strange = Data(#"{"from":"the future"}"#.utf8)
        try strange.write(to: folder.appending(path: "saved.json"))

        let store = SavedStore(folder: folder)
        #expect(store.items == SavedItems())
        store.change { $0.toggle(line) }
        #expect(try Data(contentsOf: folder.appending(path: "saved.json.unread")) == strange)
    }

    @Test func remembersWhatTheAccountHad() {
        defer { try? FileManager.default.removeItem(at: folder) }
        let store = SavedStore(folder: folder)
        store.change { $0.toggle(line) }
        #expect(store.changes == nil)

        store.link(to: "maria")
        #expect(store.changes == nil)
        store.take(AccountItems(), sent: SavedItems(), known: KnownItems())
        #expect(store.items.lines == [line])
        #expect(store.changes?.addedLines == ["varna:17"])

        store.take(AccountItems(lines: ["varna:17"]), sent: store.items, known: KnownItems())
        #expect(store.changes?.isEmpty == true)

        // The same account goes on after the next start, and another one begins anew.
        let next = SavedStore(folder: folder)
        #expect(next.riderID == "maria")
        next.change { $0.toggle(line) }
        next.link(to: "maria")
        #expect(next.changes?.removedLines == ["varna:17"])
        next.link(to: "ivo")
        #expect(next.changes == nil)

        next.unlink()
        #expect(SavedStore(folder: folder).riderID == nil)
    }
}
