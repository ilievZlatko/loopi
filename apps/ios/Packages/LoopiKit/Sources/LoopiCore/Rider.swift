/// Whom an account belongs to.
public struct Rider: Identifiable, Hashable, Codable, Sendable {
    public let id: String
    /// None when they signed in with an account that doesn't share it.
    public let email: String?
    public let name: String?
    /// The language of the emails they get, as the API calls it.
    public let language: String

    /// The API takes no longer names.
    public static let longestName = 100

    public init(id: String, email: String?, name: String?, language: String) {
        self.id = id
        self.email = email
        self.name = name
        self.language = language
    }

    /// For the profile circle.
    public var initial: String? {
        (name ?? email)?.first { $0.isLetter || $0.isNumber }.map { $0.uppercased() }
    }
}
