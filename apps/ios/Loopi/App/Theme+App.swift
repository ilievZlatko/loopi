import LoopiStore
import SwiftUI

extension Theme {
    /// `nil` follows the phone.
    var colorScheme: ColorScheme? {
        switch self {
        case .automatic: nil
        case .light: .light
        case .dark: .dark
        }
    }

    var title: LocalizedStringResource {
        switch self {
        case .automatic: .themeAutomatic
        case .light: .themeLight
        case .dark: .themeDark
        }
    }
}
