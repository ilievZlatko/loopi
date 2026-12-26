import LoopiCore
import LoopiDesign
import SwiftUI

/// Six boxes for the code from the email. Behind them is one field, so that the
/// phone can fill in the code and VoiceOver reads one thing.
struct CodeField<Name: Hashable>: View {
    @Binding var code: String
    let focus: FocusState<Name?>.Binding
    let name: Name
    let problem: LocalizedStringResource?

    var body: some View {
        VStack(alignment: .leading, spacing: Space.s) {
            Text(.accountCode)
                .textStyle(.bodyBold)
                .padding(.horizontal, Space.s)
                .accessibilityHidden(true)
            HStack(spacing: Space.m) {
                ForEach(0..<SignInRules.codeLength, id: \.self) { box($0) }
            }
            .accessibilityHidden(true)
            .overlay {
                TextField(text: $code, prompt: Text(verbatim: "")) { Text(.accountCode) }
                    .textContentType(.oneTimeCode)
                    .keyboardType(.numberPad)
                    .focused(focus, equals: name)
                    .foregroundStyle(.clear)
                    .tint(.clear)
                    .frame(maxHeight: .infinity)
                    .accessibilityLabel(Text(.accountCode))
            }
            .contentShape(.rect)
            .onTapGesture { focus.wrappedValue = name }
            if let problem { ProblemLabel(text: problem) }
        }
        .foregroundStyle(.textInk)
        .onChange(of: code) { code = SignInRules.code(in: code) }
    }

    private func box(_ index: Int) -> some View {
        let digit = code.dropFirst(index).first.map(String.init) ?? " "
        let isNext = focus.wrappedValue == name && index == code.count
        return Text(verbatim: digit)
            .textStyle(.titlePlace)
            .frame(maxWidth: .infinity, minHeight: 64)
            .glass(.clear, in: .rect(cornerRadius: 20))
            .overlay {
                if isNext || problem != nil {
                    RoundedRectangle(cornerRadius: 20).strokeBorder(.textInk, lineWidth: 2)
                }
            }
    }
}
