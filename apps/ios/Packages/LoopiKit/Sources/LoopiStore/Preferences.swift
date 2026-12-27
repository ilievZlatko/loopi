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

    /// What a trip tells the rider with a sound. All of it until they switch
    /// something off.
    private var silentAlerts: Set<TripAlert.Kind> {
        didSet { defaults.set(silentAlerts.map(\.rawValue), forKey: Key.silentAlerts) }
    }

    private enum Key {
        static let silentAlerts = "silentTripAlerts"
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
        silentAlerts = Set(
            (defaults.stringArray(forKey: Key.silentAlerts) ?? [])
                .compactMap(TripAlert.Kind.init))
    }

    public func wants(_ alert: TripAlert.Kind) -> Bool { !silentAlerts.contains(alert) }

    public func set(_ alerts: [TripAlert.Kind], isOn: Bool) {
        if isOn { silentAlerts.subtract(alerts) } else { silentAlerts.formUnion(alerts) }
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
