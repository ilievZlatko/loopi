/// What an account has saved, as the API gives it: of lines and stops only the ids.
public struct AccountItems: Equatable, Codable, Sendable {
    public var lines: [Line.ID]
    public var stops: [Stop.ID]
    public var places: [SavedPlace]

    public init(lines: [Line.ID] = [], stops: [Stop.ID] = [], places: [SavedPlace] = []) {
        self.lines = lines
        self.stops = stops
        self.places = places
    }
}
