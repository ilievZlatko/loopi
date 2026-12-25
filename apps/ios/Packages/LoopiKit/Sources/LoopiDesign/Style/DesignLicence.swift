import Foundation

/// The licences of what others made for the design. They ask to come with the app.
public enum DesignLicence: String, CaseIterable, Sendable {
    case manrope = "Manrope-OFL"
    case nunito = "Nunito-OFL"
    case phosphor = "Phosphor-MIT"

    public var text: String {
        guard
            let file = Bundle.module.url(forResource: rawValue, withExtension: "txt"),
            let text = try? String(contentsOf: file, encoding: .utf8)
        else { preconditionFailure("\(rawValue).txt is missing from LoopiDesign") }
        return text
    }
}
