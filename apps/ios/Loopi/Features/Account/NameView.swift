import Foundation
import LoopiCore
import LoopiDesign
import SwiftUI

/// Another name for the rider.
struct NameView: View {
    @State private var name: String
    @State private var isSending = false
    @State private var problem: SignInProblem?
    @FocusState private var focus: Bool?
    @Environment(AccountModel.self) private var account
    @Environment(\.dismiss) private var dismiss

    init(name: String) {
        _name = State(initialValue: name)
    }

    var body: some View {
        SignInScreen(title: Text(.accountNamePrompt)) {
            if let problem {
                NoteView(
                    icon: problem == .offline ? .wifiSlash : .warningFill,
                    text: Text(problem.textInside))
            }
            FormField(
                kind: .name, title: .accountName, prompt: Text(.accountNamePrompt), text: $name,
                focus: $focus, name: true)
            SendButton(title: .savedSave, isSending: $isSending)
                .disabled(trimmed.isEmpty || trimmed.count > Rider.longestName)
        }
        .onSubmit { if !trimmed.isEmpty { isSending = true } }
        .onAppear { focus = true }
        .task(id: isSending) {
            guard isSending else { return }
            await send()
            isSending = false
        }
    }

    private var trimmed: String { name.trimmingCharacters(in: .whitespacesAndNewlines) }

    private func send() async {
        problem = nil
        do {
            try await account.rename(to: trimmed)
            dismiss()
        } catch let error as LoopiError {
            problem = SignInProblem(error)
        } catch {
            // The rider went away.
        }
    }
}
