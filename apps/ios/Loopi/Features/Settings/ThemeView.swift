import LoopiDesign
import LoopiStore
import SwiftUI

struct ThemeView: View {
    @Environment(Preferences.self) private var preferences

    var body: some View {
        SettingsScreen(title: Text(.settingsTheme)) {
            ChoiceCard(
                Theme.allCases, chosen: preferences.theme.id,
                choose: { preferences.theme = $0 },
                row: { theme in
                    Text(theme.title)
                        .textStyle(.bodySemiBold)
                        .padding(.vertical, Space.s)
                })
        }
    }
}
