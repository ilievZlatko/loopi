import LoopiCore
import LoopiDesign
import SwiftUI

/// A new password with a code from an email: for who forgot theirs, and for who
/// wants another one.
struct NewPasswordView: View {
    @Bindable var draft: SignInDraft
    let done: () -> Void

    @State private var isSending = false
    @State private var problem: SignInProblem?
    /// When the last code went out. `nil` while we ask for the email.
    @State private var sentAt: Date?
    @FocusState private var focus: Bool?
    @Environment(AccountModel.self) private var account

    var body: some View {
        if let sentAt {
            CodeView(email: email, sentAt: sentAt, done: done) {
                self.sentAt = nil
            } sendAgain: {
                try await account.sendCode(to: email)
                self.sentAt = .now
            }
        } else {
            emailStep
        }
    }

    /// Whoever is logged in changes their own.
    private var ownEmail: String? { account.rider?.email }
    private var email: String { ownEmail ?? draft.trimmedEmail }

    private var emailStep: some View {
        SignInScreen(
            title: Text(ownEmail == nil ? .accountResetTitle : .accountPasswordNew),
            text: Text(
                verbatim: String(
                    localized: ownEmail.map { .accountChangeText($0) } ?? .accountResetText))
        ) {
            if let problem, !problem.isAboutAField {
                NoteView(
                    icon: problem == .offline ? .wifiSlash : .warningFill,
                    text: Text(ownEmail == nil ? problem.text : problem.textInside))
            }
            if ownEmail == nil {
                FormField(
                    kind: .email, title: .accountEmail, prompt: Text(verbatim: "name@example.com"),
                    text: $draft.email, focus: $focus, name: true,
                    problem: problem?.isAboutAField == true ? problem?.text : nil)
            }
            SendButton(title: .accountResetAction, isSending: $isSending)
                .disabled(ownEmail == nil && !draft.hasEmail)
        }
        .onSubmit { if draft.hasEmail { isSending = true } }
        .task(id: isSending) {
            guard isSending else { return }
            await send()
            isSending = false
        }
    }

    private func send() async {
        focus = nil
        problem = nil
        do {
            try await account.sendCode(to: email)
            sentAt = .now
        } catch let error as LoopiError {
            problem = SignInProblem(error)
        } catch {
            // The rider went away.
        }
    }
}
