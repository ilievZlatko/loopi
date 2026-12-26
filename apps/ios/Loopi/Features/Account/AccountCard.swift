import LoopiCore
import LoopiDesign
import SwiftUI

/// The top of Settings: who is logged in, or the way in.
struct AccountCard: View {
    @State private var isComingIn = false
    @Environment(AccountModel.self) private var account

    var body: some View {
        SettingsCard {
            if let rider = account.rider {
                NavigationLink(value: SettingsPage.account) {
                    RiderRow(rider: rider, title: rider.title, text: rider.subtitle, leadsOn: true)
                }
            } else {
                Button {
                    isComingIn = true
                } label: {
                    RiderRow(
                        rider: nil, title: Text(.settingsJoinTitle),
                        text: Text(
                            account.hasToLogInAgain ? .settingsLoggedOut : .settingsJoinText),
                        leadsOn: true)
                }
            }
        }
        .fullScreenCover(isPresented: $isComingIn) { SignInFlow() }
    }
}

extension Rider {
    /// Their name, or else their email.
    var title: Text {
        if let title = name ?? email { Text(verbatim: title) } else { Text(.accountTitle) }
    }

    /// Their email, when it isn't the title.
    var subtitle: Text? {
        name == nil ? nil : email.map { Text(verbatim: $0) }
    }
}
