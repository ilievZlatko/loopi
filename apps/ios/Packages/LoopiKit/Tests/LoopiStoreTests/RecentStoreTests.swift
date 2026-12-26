import Foundation
import LoopiCore
import LoopiStore
import Testing

@MainActor
struct RecentStoreTests {
    @Test func remembersAtTheNextStart() {
        let folder = URL.temporaryDirectory.appending(path: "RecentStoreTests \(UUID())")
        defer { try? FileManager.default.removeItem(at: folder) }
        let place = TripPlace(
            kind: .stop, name: "Cathedral",
            location: Coordinate(latitude: 43.2, longitude: 27.9))
        RecentStore(folder: folder).change { $0.add(place, in: "varna") }
        #expect(RecentStore(folder: folder).items.places(in: "varna") == [place])
    }
}
