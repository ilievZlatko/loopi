import Foundation
import LoopiCore
import Observation

/// What the rider has typed so far, so that it follows them from page to page.
@MainActor @Observable
final class SignInDraft {
    var name = ""
    var email = ""
    var password = ""

    var hasEmail: Bool { SignInRules.isEmail(email.trimmingCharacters(in: .whitespaces)) }
    var trimmedEmail: String { email.trimmingCharacters(in: .whitespaces) }
}
