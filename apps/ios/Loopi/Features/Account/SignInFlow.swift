import LoopiDesign
import SwiftUI

/// Joining and logging in, over the whole app. "Not now" is always there: an
/// account is only for having the same on every phone.
struct SignInFlow: View {
    @State private var path: [SignInPage] = []
    @State private var draft = SignInDraft()
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack(path: $path) {
            JoinView(path: $path)
                .navigationDestination(for: SignInPage.self) { page in
                    switch page {
                    case .create: CreateAccountView(draft: draft, path: $path)
                    case .logIn: LogInView(draft: draft, path: $path) { dismiss() }
                    case .newPassword: NewPasswordView(draft: draft) { dismiss() }
                    case .welcome: WelcomeView { dismiss() }
                    }
                }
        }
        .foregroundStyle(.textInk)
    }
}
