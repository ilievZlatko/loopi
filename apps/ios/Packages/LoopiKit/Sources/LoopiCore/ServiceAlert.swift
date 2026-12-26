import Foundation

/// A city's notice about a change to its lines, in its own words.
public struct ServiceAlert: Identifiable, Hashable, Sendable {
    /// What it means for riders. The raw value is what the API calls it.
    public enum Effect: String, Sendable {
        case noService = "no_service"
        case reducedService = "reduced_service"
        case delays, detour
        case stopMoved = "stop_moved"
        case extraService = "extra_service"
        case modifiedService = "modified_service"
        /// Also one that this version doesn't know yet.
        case other

        public init(named name: String) {
            self = Self(rawValue: name) ?? .other
        }
    }

    /// Stays the same while the notice does.
    public let id: String
    public let effect: Effect
    /// Plain text with line breaks. Often long.
    public let text: String
    /// The text's language, such as `en`: the city doesn't write in all of ours.
    public let language: String
    /// Those the city names in its data. Its text may name more.
    public let lines: [Line]
    /// When it starts, if the city says so. There is no end here: Sofia's data
    /// often gives another one than the notice itself.
    public let start: Date?
    /// The city's page about it.
    public let address: URL?

    public init(
        id: String, effect: Effect, text: String, language: String, lines: [Line], start: Date?,
        address: URL?
    ) {
        self.id = id
        self.effect = effect
        self.text = text
        self.language = language
        self.lines = lines
        self.start = start
        self.address = address
    }

    /// Whether it only starts later.
    public func isAhead(at now: Date) -> Bool {
        start.map { $0 > now } ?? false
    }

    func names(any own: Set<Line.ID>) -> Bool {
        lines.contains { own.contains($0.id) }
    }

    /// Its lines by kind of vehicle: Sofia has a tram 1 and a trolleybus 1.
    public var linesByMode: [(mode: VehicleMode, lines: [Line])] {
        lines.reduce(into: []) { groups, line in
            if let index = groups.firstIndex(where: { $0.mode == line.mode }) {
                groups[index].lines.append(line)
            } else {
                groups.append((line.mode, [line]))
            }
        }
    }
}
