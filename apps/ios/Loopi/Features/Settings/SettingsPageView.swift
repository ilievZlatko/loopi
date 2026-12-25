import SwiftUI

struct SettingsPageView: View {
    let page: SettingsPage

    var body: some View {
        switch page {
        case .settings: SettingsView()
        case .city: SettingsScreen(title: Text(.cityTitle)) { CityChoice() }
        case .theme: ThemeView()
        case .sources: SourcesView()
        case .licence(let licence): LicenceView(licence: licence)
        }
    }
}
