import LoopiDesign
import SwiftUI

/// One thing the rider should know about what they see, and what they can do
/// about it.
struct NoteView: View {
    let icon: Icon
    let text: Text
    var glass = AuraGlass.clear
    var action: (title: LocalizedStringResource, run: () -> Void)?

    var body: some View {
        if let action {
            Button(action: action.run) { label(action.title) }
                .buttonStyle(.plain)
        } else {
            label(nil)
                .accessibilityElement(children: .combine)
        }
    }

    private func label(_ action: LocalizedStringResource?) -> some View {
        HStack(spacing: Space.m) {
            IconView(icon, size: 22)
            VStack(alignment: .leading, spacing: 0) {
                text.textStyle(.smallSemiBold)
                if let action { Text(action).textStyle(.bodyBold) }
            }
            .multilineTextAlignment(.leading)
            .frame(maxWidth: .infinity, alignment: .leading)
            if action != nil { IconView(.caretRight, size: 18) }
        }
        .foregroundStyle(.textInk)
        .padding(.horizontal, Space.l)
        .padding(.vertical, Space.s)
        .frame(minHeight: 52)
        .glass(glass, in: .rect(cornerRadius: 26))
        .contentShape(.rect(cornerRadius: 26))
    }
}
