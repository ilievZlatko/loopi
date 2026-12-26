import LoopiCore

/// What a copy is of. Names are in the rider's language, so each has its own.
public struct CopyKey<Value: Codable & Sendable>: Sendable {
    let folder: CopyFolder
    let name: String

    private init(_ folder: CopyFolder, _ parts: String...) {
        self.folder = folder
        name = parts.joined(separator: " ")
    }
}

extension CopyKey<[Line]> {
    public static func lines(in city: City.ID, names: Language) -> CopyKey {
        CopyKey(.lists, "lines", city, names.rawValue)
    }
}

extension CopyKey<[Stop]> {
    public static func stops(in city: City.ID, names: Language) -> CopyKey {
        CopyKey(.lists, "stops", city, names.rawValue)
    }
}

extension CopyKey<LineDay> {
    public static func line(_ id: Line.ID, on day: ServiceDay, in language: Language) -> CopyKey {
        CopyKey(.days, "line", id, day.text, language.rawValue)
    }
}

extension CopyKey<StopDay> {
    /// - Parameter pole: Every id of the pole. Their order doesn't matter.
    public static func stop(_ pole: [Stop.ID], on day: ServiceDay, in language: Language)
        -> CopyKey
    {
        CopyKey(.days, "stop", pole.min() ?? "", day.text, language.rawValue)
    }
}
