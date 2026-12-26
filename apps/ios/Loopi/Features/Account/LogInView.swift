import LoopiCore
import LoopiDesign
import SwiftUI

struct LogInView: View {
    @Bindable var draft: SignInDraft
    @Binding var path: [SignInPage]
    let done: () -> Void

    private enum Field { case email, password }

    @State private var isSending = false
    @State private var problem: SignInProblem?
    @FocusState private var focus: Field?
    @Environment(AccountModel.self) private var account

    var body: some View {
        SignInScreen(title: Text(.accountLogInTitle), text: Text(.accountLogInText)) {
            if let problem, !problem.isAboutAField {
                NoteView(
                    icon: problem == .offline ? .wifiSlash : .warningFill, text: Text(problem.text))
            }
            FormField(
                kind: .email, title: .accountEmail, prompt: Text(verbatim: "name@example.com"),
                text: $draft.email, focus: $focus, name: .email)
            FormField(
                kind: .password, title: .accountPassword, prompt: Text(.accountPasswordYours),
                text: $draft.password, focus: $focus, name: .password,
                problem: problem?.isAboutAField == true ? problem?.text : nil)
            SmallLink(title: .accountForgot) { path.append(.newPassword) }
                .frame(maxWidth: .infinity, alignment: .trailing)
            SendButton(title: .accountLogIn, isSending: $isSending)
                .disabled(!isComplete)
        } footer: {
            SmallLink(question: .accountNewHere, title: .accountCreateAction) { path = [.create] }
        }
        .onSubmit {
            if focus == .email { focus = .password } else if isComplete { isSending = true }
        }
        .task(id: isSending) {
            guard isSending else { return }
            await send()
            isSending = false
        }
    }

    private var isComplete: Bool { draft.hasEmail && !draft.password.isEmpty }

    private func send() async {
        focus = nil
        problem = nil
        do {
            try await account.logIn(email: draft.trimmedEmail, password: draft.password)
            done()
        } catch let error as LoopiError {
            problem = SignInProblem(error)
        } catch {
            // The rider went away.
        }
    }
}
