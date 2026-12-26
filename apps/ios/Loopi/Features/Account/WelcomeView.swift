import LoopiCore
import LoopiDesign
import SwiftUI

/// The account is there.
struct WelcomeView: View {
    let done: () -> Void

    @Environment(AccountModel.self) private var account

    var body: some View {
        BusPage(diameter: 300, title: title, text: Text(.accountWelcomeText)) {
            Button(.accountWelcomeAction, action: done)
                .buttonStyle(.main)
                .controlSize(.large)
        }
        .navigationBarBackButtonHidden()
    }

    private var title: Text {
        if let name = account.rider?.name {
            // As plain text: a name isn't Markdown.
            Text(verbatim: String(localized: .accountWelcomeName(name)))
        } else {
            Text(.accountWelcomeTitle)
        }
    }
}
