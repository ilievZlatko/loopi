import Foundation

/// What the build settings in `Config/` tell the app.
enum AppSettings {
    static let apiAddress: URL = {
        guard
            let text = Bundle.main.object(forInfoDictionaryKey: "LoopiAPIURL") as? String,
            let address = URL(string: text), address.host() != nil
        else {
            fatalError("LOOPI_API_URL is missing. See apps/ios/Config/Local.example.xcconfig.")
        }
        return address
    }()

    /// Such as `0.1.0`.
    static let version =
        Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String
}
