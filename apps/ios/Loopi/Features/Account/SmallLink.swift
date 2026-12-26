import LoopiDesign
import SwiftUI

/// A short way to another page, underlined so that it looks like one.
struct SmallLink: View {
    /// What it is about, before the link.
    var question: LocalizedStringResource?
    let title: LocalizedStringResource
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            WrapLayout {
                if let question {
                    Text(question)
                        .textStyle(.bodySemiBold)
                        .foregroundStyle(.textSub)
                }
                Text(title)
                    .underline()
                    .textStyle(.bodyBold)
                    .foregroundStyle(.textInk)
            }
            .padding(.horizontal, Space.s)
            .frame(minHeight: Size.tap)
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityElement(children: .combine)
    }
}
