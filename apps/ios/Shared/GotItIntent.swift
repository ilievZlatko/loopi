import AppIntents

/// "Got it" in the Dynamic Island and on the Lock Screen. iOS runs it in the app.
struct GotItIntent: LiveActivityIntent {
    static let title: LocalizedStringResource = "trip.got_it"
    static let isDiscoverable = false

    /// What the app does then.
    @MainActor static var act: () -> Void = {}

    @MainActor func perform() async throws -> some IntentResult {
        Self.act()
        return .result()
    }
}
