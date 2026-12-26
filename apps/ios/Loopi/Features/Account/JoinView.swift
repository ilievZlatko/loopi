import LoopiDesign
import SwiftUI

/// What an account is good for, before anything is asked.
struct JoinView: View {
    @Binding var path: [SignInPage]

    @Environment(\.dismiss) private var dismiss

    var body: some View {
        BusPage(diameter: 202, title: Text(.accountJoinTitle), text: Text(.accountJoinText)) {
            Button {
                path.append(.create)
            } label: {
                HStack(spacing: Space.m) {
                    IconView(.envelopeSimple, size: 22)
                    Text(.accountJoinEmail)
                }
            }
            .buttonStyle(.main)
            .controlSize(.large)
            PrivacyNote()
            SmallLink(question: .accountHaveOne, title: .accountLogIn) { path.append(.logIn) }
        }
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button {
                    dismiss()
                } label: {
                    Text(.accountNotNow).textStyle(.bodyBold)
                }
            }
        }
    }
}
