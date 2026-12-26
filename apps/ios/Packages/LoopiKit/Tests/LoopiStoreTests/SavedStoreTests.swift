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
}
