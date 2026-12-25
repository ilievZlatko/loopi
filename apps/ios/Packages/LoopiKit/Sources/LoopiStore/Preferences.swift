import Foundation
import LoopiCore
import Observation

/// What the rider chose, kept on this phone.
@MainActor @Observable
public final class Preferences {
    /// The whole city and not only its id, so the app knows its name and where
    /// the map opens without a connection. `nil` until the rider has chosen.
    public private(set) var city: City?

    public var theme: Theme {
        didSet { defaults.set(theme.rawValue, forKey: Key.theme) }
    }

    private enum Key {
        static let city = "city"
        static let theme = "theme"
    }

    private let defaults: UserDefaults

    public init(defaults: UserDefaults = .standard) {
        self.defaults = defaults
        // One that this version can't read counts as none: the app asks again.
        city = defaults.data(forKey: Key.city).flatMap {
            try? JSONDecoder().decode(City.self, from: $0)
        }
        theme = defaults.string(forKey: Key.theme).flatMap(Theme.init) ?? .automatic
    }

    public func choose(_ city: City) {
        self.city = city
        defaults.set(try? JSONEncoder().encode(city), forKey: Key.city)
    }

    /// Takes over what the API says today about the chosen city. A city that
    /// isn't in the answer stays chosen.
    public func refreshCity(from cities: [City]) {
        guard let latest = cities.first(where: { $0.id == city?.id }), latest != city else {
            return
        }
        choose(latest)
    }
}
