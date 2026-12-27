import LoopiCore
import LoopiDesign
import LoopiStore
import SwiftUI

struct SettingsView: View {
    @Environment(Preferences.self) private var preferences

    var body: some View {
        SettingsScreen(title: Text(.settingsTitle)) {
            AccountCard()
            SettingsCard {
                NavigationLink(value: SettingsPage.city) {
                    SettingsRow(
                        .mapPinFill, .settingsCity,
                        value: preferences.city.map { Text($0.name(in: .ofTheApp)) })
                }
                SettingsLine()
                LanguageLink()
                SettingsLine()
                NavigationLink(value: SettingsPage.theme) {
                    SettingsRow(.moon, .settingsTheme, value: Text(preferences.theme.title))
                }
                SettingsLine()
                NavigationLink(value: SettingsPage.notifications) {
                    SettingsRow(.bell, .notifyTitle)
                }
            }
            SettingsCard {
                NavigationLink(value: SettingsPage.sources) {
                    SettingsRow(.infoFill, .settingsSources)
                }
            }
            if let version = AppSettings.version {
                Text(verbatim: "Loopi \(version)")
                    .textStyle(.captionSemiBold)
                    .foregroundStyle(.textSub)
                    .frame(maxWidth: .infinity)
                    .padding(.top, Space.s)
            }
        }
    }
}
