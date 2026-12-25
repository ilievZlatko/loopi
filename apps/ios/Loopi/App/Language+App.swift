import Foundation
import LoopiCore

extension Language {
    /// The language the app's own texts are in, so that names match them.
    static let ofTheApp = Language(preferred: Bundle.main.preferredLocalizations)
}
