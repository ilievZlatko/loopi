import LoopiCore
import LoopiDesign
import SwiftUI

/// The code from the email and the new password.
struct CodeView: View {
    let email: String
    let sentAt: Date
    let done: () -> Void
    let changeEmail: () -> Void
    let sendAgain: () async throws -> Void

    private enum Field { case code, password }

    @State private var code = ""
    @State private var password = ""
    @State private var isSending = false
    @State private var isSendingAgain = false
    @State private var problem: SignInProblem?
    @FocusState private var focus: Field?
    @Environment(AccountModel.self) private var account

    /// The API sends one a minute, in seconds.
    private static let pause: TimeInterval = 60

    var body: some View {
        // As plain text: SwiftUI makes a link of an address in a localized one.
        SignInScreen(
            title: Text(.accountCodeTitle),
            text: Text(verbatim: String(localized: sentText))
        ) {
            if let problem, !problem.isAboutAField {
                NoteView(
                    icon: problem == .offline ? .wifiSlash : .warningFill, text: Text(problem.text))
            }
            CodeField(
                code: $code, focus: $focus, name: .code,
                problem: problem?.isAboutAField == true ? problem?.text : nil)
            FormField(
                kind: .newPassword, title: .accountPasswordNew,
                prompt: Text(.accountPasswordChoose), text: $password, focus: $focus,
                name: .password, hint: .accountPasswordHint)
            SendButton(
                title: account.rider == nil ? .accountCodeSave : .savedSave, isSending: $isSending
            )
            .disabled(!isComplete)
            WrapLayout {
                newCode
                if account.rider == nil {
                    SmallLink(title: .accountOtherEmail, action: changeEmail)
                }
            }
        }
        .onSubmit { if isComplete { isSending = true } }
        .onAppear { focus = .code }
        .onChange(of: code) {
            guard code.count == SignInRules.codeLength else { return }
            focus = SignInRules.isPassword(password) ? nil : .password
        }
        .task(id: isSending) {
            guard isSending else { return }
            await send()
            isSending = false
        }
        .task(id: isSendingAgain) {
            guard isSendingAgain else { return }
            await ask(sendAgain)
            isSendingAgain = false
        }
    }

    /// We tell nobody whether an email has an account.
    private var sentText: LocalizedStringResource {
        account.rider == nil ? .accountCodeText(email) : .accountCodeSent(email)
    }

    private var isComplete: Bool {
        code.count == SignInRules.codeLength && SignInRules.isPassword(password)
    }

    private var newCode: some View {
        TimelineView(.periodic(from: sentAt, by: 1)) { moment in
            let wait = Self.pause - moment.date.timeIntervalSince(sentAt)
            if wait > 0 {
                HStack(spacing: Space.s) {
                    IconView(.clock, size: 18)
                    Text(
                        .accountCodeWait(
                            Duration.seconds(wait.rounded(.up)).formatted(
                                .time(pattern: .minuteSecond)))
                    )
                    .textStyle(.bodySemiBold)
                    .monospacedDigit()
                }
                .padding(.horizontal, Space.s)
                .frame(minHeight: Size.tap)
                .accessibilityElement(children: .combine)
            } else {
                SmallLink(title: .accountCodeAgain) { isSendingAgain = true }
                    .disabled(isSendingAgain)
            }
        }
    }

    private func send() async {
        focus = nil
        await ask {
            try await account.setPassword(password, code: code, email: email)
            done()
        }
        if problem == .badCode {
            code = ""
            focus = .code
        }
    }

    private func ask(_ call: () async throws -> Void) async {
        problem = nil
        do {
            try await call()
        } catch let error as LoopiError {
            problem = SignInProblem(error)
        } catch {
            // The rider went away.
        }
    }
}
