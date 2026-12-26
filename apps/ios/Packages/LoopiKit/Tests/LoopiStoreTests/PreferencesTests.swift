import Foundation
import LoopiCore
import LoopiStore
import Testing

@MainActor
struct PreferencesTests {
    private let defaults: UserDefaults
    private let suite = "PreferencesTests.\(UUID().uuidString)"

    init() throws {
        defaults = try #require(UserDefaults(suiteName: suite))
    }

    @Test func startsWithoutACityAndLikeThePhone() {
        let preferences = Preferences(defaults: defaults)
        #expect(preferences.city == nil)
        #expect(preferences.theme == .automatic)
    }

    @Test func remembersTheChoicesAtTheNextStart() {
        defer { defaults.removePersistentDomain(forName: suite) }
        let before = Preferences(defaults: defaults)
        before.choose(city("varna"))
        before.theme = .dark

        let after = Preferences(defaults: defaults)
        #expect(after.city == city("varna"))
        #expect(after.theme == .dark)
    }

    @Test func asksAgainWhenItCannotReadWhatIsSaved() {
        defer { defaults.removePersistentDomain(forName: suite) }
        defaults.set(Data(#"{"id":"varna"}"#.utf8), forKey: "city")
        defaults.set("sepia", forKey: "theme")

        let preferences = Preferences(defaults: defaults)
        #expect(preferences.city == nil)
        #expect(preferences.theme == .automatic)
    }

    /// Versions before the map's stops kept no area.
    @Test func keepsACityChosenInAnOlderVersion() throws {
        defer { defaults.removePersistentDomain(forName: suite) }
        let kept = try JSONEncoder().encode(city("varna"))
        #expect(!String(decoding: kept, as: UTF8.self).contains("area"))
        defaults.set(kept, forKey: "city")

        #expect(Preferences(defaults: defaults).city == city("varna"))
    }

    @Test func takesOverNewsAboutTheChosenCityOnly() {
        defer { defaults.removePersistentDomain(forName: suite) }
        let preferences = Preferences(defaults: defaults)
        preferences.refreshCity(from: [city("sofia")])
        #expect(preferences.city == nil)

        preferences.choose(city("varna"))
        preferences.refreshCity(from: [city("sofia", isLive: true)])
        #expect(preferences.city == city("varna"))

        preferences.refreshCity(from: [city("sofia"), city("varna", isLive: true)])
        #expect(preferences.city == city("varna", isLive: true))
        #expect(Preferences(defaults: defaults).city == city("varna", isLive: true))
    }

    private func city(_ id: String, isLive: Bool = false) -> City {
        City(
            id: id, names: [.english: id.capitalized, .bulgarian: "Град"],
            center: Coordinate(latitude: 43.2, longitude: 27.9), area: nil,
            timeZone: "Europe/Sofia",
            isLive: isLive,
            credit: DataCredit(name: "Source", address: URL(string: "https://example.com")))
    }
}
