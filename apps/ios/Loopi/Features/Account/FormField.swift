import LoopiDesign
import SwiftUI

/// Something the rider types to come in: its name above it, and under it what
/// is asked for or what is wrong.
struct FormField<Name: Hashable>: View {
    enum Kind {
        case name, email, password, newPassword
    }

    let kind: Kind
    let title: LocalizedStringResource
    let prompt: Text
    @Binding var text: String
    let focus: FocusState<Name?>.Binding
    let name: Name
    var hint: LocalizedStringResource?
    var problem: LocalizedStringResource?

    @State private var isShown = false
    @Environment(\.dynamicTypeSize) private var textSize

    var body: some View {
        VStack(alignment: .leading, spacing: Space.s) {
            Text(title)
                .textStyle(.bodyBold)
                .padding(.horizontal, Space.s)
                // The field says it itself.
                .accessibilityHidden(true)
            HStack(spacing: Space.s) {
                field
                    .textStyle(.rowSemiBold)
                    .focused(focus, equals: name)
                    .accessibilityLabel(Text(title))
                if isSecret { showButton }
            }
            .padding(.leading, 21)
            .padding(.trailing, isSecret ? Space.m : 21)
            .frame(minHeight: Size.button)
            .glass(.clear, in: .rect(cornerRadius: Size.button / 2))
            .overlay {
                if focus.wrappedValue == name || problem != nil {
                    RoundedRectangle(cornerRadius: Size.button / 2)
                        .strokeBorder(.textInk, lineWidth: 2)
                }
            }
            .contentShape(.rect)
            .onTapGesture { focus.wrappedValue = name }
            if let problem {
                ProblemLabel(text: problem)
            } else if let hint {
                Text(hint)
                    .textStyle(.smallSemiBold)
                    .padding(.horizontal, Space.s)
            }
        }
        .foregroundStyle(.textInk)
    }

    private var isSecret: Bool { kind == .password || kind == .newPassword }

    @ViewBuilder private var field: some View {
        // Large text leaves no room for it beside "Show", and the title says it.
        let prompt =
            isSecret && textSize.isAccessibilitySize
            ? Text(verbatim: "") : prompt.foregroundStyle(.textInk.opacity(0.75))
        switch kind {
        case .name:
            TextField(text: $text, prompt: prompt) { Text(title) }
                .textContentType(.nickname)
                .submitLabel(.next)
        case .email:
            TextField(text: $text, prompt: prompt) { Text(title) }
                // The pair of a password, so that the phone fills in both.
                .textContentType(.username)
                .keyboardType(.emailAddress)
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
                .submitLabel(.next)
        case .password, .newPassword:
            Group {
                if isShown {
                    TextField(text: $text, prompt: prompt) { Text(title) }
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                } else {
                    SecureField(text: $text, prompt: prompt) { Text(title) }
                }
            }
            .textContentType(kind == .password ? .password : .newPassword)
            .submitLabel(.go)
        }
    }

    private var showButton: some View {
        Button {
            let hadFocus = focus.wrappedValue == name
            isShown.toggle()
            // It is another field for the system, so it would lose the keyboard.
            if hadFocus { Task { focus.wrappedValue = name } }
        } label: {
            Text(isShown ? .accountPasswordHide : .accountPasswordShow)
                .textStyle(.bodyBold)
                .fixedSize()
                .padding(.horizontal, Space.s)
                .frame(minWidth: Size.tap, minHeight: Size.tap)
                .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(
            Text(isShown ? .accountPasswordHideLong : .accountPasswordShowLong))
    }
}
