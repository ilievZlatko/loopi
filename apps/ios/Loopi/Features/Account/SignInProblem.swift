import LoopiCore
import SwiftUI

/// Why the rider can't come in, and what they can do about it.
enum SignInProblem: Equatable {
    case emailTaken, badEmail, wrongPassword, badCode, tooManyTries, noMail, offline, unavailable

    init(_ error: LoopiError) {
        self =
            switch error.code {
            case nil: error == .offline ? .offline : .unavailable
            case "email_taken": .emailTaken
            case "invalid_request": .badEmail
            case "invalid_credentials": .wrongPassword
            case "code_invalid": .badCode
            case "rate_limited": .tooManyTries
            case "mail_unavailable": .noMail
            default: .unavailable
            }
    }

    var text: LocalizedStringResource {
        switch self {
        case .emailTaken: .accountProblemEmailTaken
        case .badEmail: .accountProblemEmail
        case .wrongPassword: .accountProblemPassword
        case .badCode: .accountProblemCode
        case .tooManyTries: .accountProblemTries
        case .noMail: .accountProblemMail
        case .offline: .accountProblemOffline
        case .unavailable: .accountProblemOther
        }
    }

    /// For who is logged in already.
    var textInside: LocalizedStringResource {
        self == .offline ? .errorOfflineText : text
    }

    /// Whether it is about one of the fields, and stands under it.
    var isAboutAField: Bool {
        switch self {
        case .emailTaken, .badEmail, .wrongPassword, .badCode: true
        case .tooManyTries, .noMail, .offline, .unavailable: false
        }
    }
}
