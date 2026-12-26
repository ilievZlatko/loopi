/// A city Loopi works in. Which ones there are is the API's to say, so a new
/// city shows up in apps that are already installed.
public struct City: Identifiable, Hashable, Codable, Sendable {
    /// Every line, stop and trip id in the city starts with it: `varna:1000`.
    public let id: String
    public let names: [Language: String]
    /// Where the map opens without the rider's position.
    public let center: Coordinate
    /// Where its lines run. `nil` for a city that an older version of the app kept.
    public let area: CityArea?
    public let timeZone: String
    /// Whether any of its lines has live times or positions right now.
    public let isLive: Bool
    /// Whom the timetable's licence asks to name.
    public let credit: DataCredit

    public init(
        id: String, names: [Language: String], center: Coordinate, area: CityArea?,
        timeZone: String,
        isLive: Bool, credit: DataCredit
    ) {
        self.id = id
        self.names = names
        self.center = center
        self.area = area
        self.timeZone = timeZone
        self.isLive = isLive
        self.credit = credit
    }

    public func contains(_ point: Coordinate) -> Bool {
        area?.contains(point) ?? false
    }

    public func name(in language: Language) -> String {
        names[language] ?? names[.english] ?? id
    }
}

extension City {
    /// The city that a line, stop or trip belongs to: its id starts with it.
    public static func id(of something: String) -> String {
        String(something.prefix { $0 != ":" })
    }
}
