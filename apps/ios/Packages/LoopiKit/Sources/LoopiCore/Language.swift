/// The languages Loopi speaks. The raw value is what the API calls it.
public enum Language: String, CaseIterable, Codable, CodingKeyRepresentable, Sendable {
    case bulgarian = "bg"
    case english = "en"
    case ukrainian = "uk"
    case german = "de"

    /// The first of the rider's languages that Loopi speaks, else English.
    /// Takes identifiers such as `bg-BG`, `uk` or `de_AT`.
    public init(preferred identifiers: [String]) {
        let codes = identifiers.lazy.map { $0.prefix { $0 != "-" && $0 != "_" }.lowercased() }
        self = codes.compactMap(Language.init(rawValue:)).first ?? .english
    }
}
