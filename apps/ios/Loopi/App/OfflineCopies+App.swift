import LoopiStore

extension OfflineCopies {
    /// One for the whole app, so that nobody reads what another is writing.
    static let ofTheApp = OfflineCopies()
}
