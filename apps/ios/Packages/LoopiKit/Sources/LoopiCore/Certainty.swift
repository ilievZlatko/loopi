/// How we know a time. The raw value is what the API calls it.
public enum Certainty: String, Codable, Sendable {
    /// From the vehicle itself.
    case live
    /// Worked out from where the vehicle is.
    case estimated
    /// From the timetable.
    case scheduled

    /// One that this version doesn't know promises nothing: it counts as the timetable's.
    public init(named name: String) {
        self = Self(rawValue: name) ?? .scheduled
    }
}
