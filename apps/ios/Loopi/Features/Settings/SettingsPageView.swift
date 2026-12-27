import LoopiCore
import SwiftUI

struct SettingsPageView: View {
    let page: SettingsPage

    @Environment(AccountModel.self) private var account
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        switch page {
        case .settings: SettingsView()
        case .city: SettingsScreen(title: Text(.cityTitle)) { CityChoice() }
        case .theme: ThemeView()
        case .notifications: NotificationsView()
        case .sources: SourcesView()
        case .account: AccountView()
        case .name: NameView(name: account.rider?.name ?? "")
        case .password: NewPasswordView(draft: SignInDraft()) { dismiss() }
        case .licence(let licence): LicenceView(licence: licence)
        }
    }
}
