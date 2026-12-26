import LoopiCore
import LoopiDesign
import SwiftUI

struct CreateAccountView: View {
    @Bindable var draft: SignInDraft
    @Binding var path: [SignInPage]

    private enum Field { case name, email, password }

    @State private var isSending = false
    @State private var problem: SignInProblem?
    @FocusState private var focus: Field?
    @Environment(AccountModel.self) private var account

    var body: some View {
        SignInScreen(title: Text(.accountCreateTitle)) {
            if let problem, !problem.isAboutAField {
                NoteView(
                    icon: problem == .offline ? .wifiSlash : .warningFill, text: Text(problem.text))
            }
            FormField(
                kind: .name, title: .accountName, prompt: Text(.accountNamePrompt),
                text: $draft.name, focus: $focus, name: .name)
            FormField(
                kind: .email, title: .accountEmail, prompt: Text(verbatim: "name@example.com"),
                text: $draft.email, focus: $focus, name: .email,
                problem: problem?.isAboutAField == true ? problem?.text : nil)
            FormField(
                kind: .newPassword, title: .accountPassword,
                prompt: Text(.accountPasswordChoose), text: $draft.password, focus: $focus,
                name: .password, hint: .accountPasswordHint)
            if problem == .emailTaken {
                VStack(spacing: Space.m) {
                    Button(.accountLogInInstead) { path = [.logIn] }
                        .buttonStyle(.main)
                    Button(.accountOtherEmail) {
                        draft.email = ""
                        focus = .email
                    }
                    .buttonStyle(.quiet)
                }
                .controlSize(.large)
            } else {
                SendButton(title: .accountCreateAction, isSending: $isSending)
                    .disabled(!isComplete)
            }
        } footer: {
            PrivacyNote()
            SmallLink(question: .accountHaveOne, title: .accountLogIn) { path = [.logIn] }
        }
        .onSubmit(next)
        .onChange(of: draft.email) { problem = nil }
        .task(id: isSending) {
            guard isSending else { return }
            await send()
            isSending = false
        }
    }

    private var isComplete: Bool {
        draft.hasEmail && SignInRules.isPassword(draft.password)
    }

    private func next() {
        switch focus {
        case .name: focus = .email
        case .email: focus = .password
        default: if isComplete, problem != .emailTaken { isSending = true }
        }
    }

    private func send() async {
        focus = nil
        problem = nil
        do {
            try await account.join(
                email: draft.trimmedEmail, password: draft.password, name: draft.name)
            path = [.welcome]
        } catch let error as LoopiError {
            problem = SignInProblem(error)
        } catch {
            // The rider went away.
        }
    }
}
