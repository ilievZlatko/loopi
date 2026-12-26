import LoopiDesign
import SwiftUI
import UIKit

/// iOS keeps each app's language, so that its questions and the Lock Screen
/// speak it too. This opens Loopi's page there.
struct LanguageLink: View {
    @Environment(\.openURL) private var openURL

    var body: some View {
        Button {
            guard let page = URL(string: UIApplication.openSettingsURLString) else { return }
            openURL(page)
        } label: {
            SettingsRow(
                .globe, .settingsLanguage, value: Text(.languageName), sign: .arrowSquareOut)
        }
        .accessibilityHint(Text(.settingsLanguageHint))
    }
}
