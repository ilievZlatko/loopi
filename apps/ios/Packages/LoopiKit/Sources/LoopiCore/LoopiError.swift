/// Why the API gave no answer, as far as a screen has to tell them apart.
public enum LoopiError: Error, Equatable, Sendable {
    /// No connection, or no answer in time.
    case offline
    /// The API said no. Act on the code; the message is for developers.
    case refused(status: Int, code: String, message: String)
    /// An answer this version of the app doesn't understand.
    case unreadable
}
