import LoopiAPI

extension LoopiClient {
    /// One for the whole app, so that its calls share their connections.
    static let ofTheApp = LoopiClient(address: AppSettings.apiAddress)
}
