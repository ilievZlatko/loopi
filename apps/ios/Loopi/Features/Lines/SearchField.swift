import LoopiDesign
import SwiftUI

/// Where the rider types what to look for.
struct SearchField: View {
    @Binding var words: String
    let prompt: LocalizedStringResource
    /// Whether the keyboard comes at once: the page is only for searching.
    var isReady = false

    @FocusState private var isFocused: Bool

    var body: some View {
        HStack(spacing: Space.m) {
            IconView(.magnifyingGlass, size: 24)
            TextField(text: $words, prompt: Text(prompt).foregroundStyle(.textInk)) {
                Text(prompt)
            }
            .textStyle(.rowMedium)
            .autocorrectionDisabled()
            .submitLabel(.search)
            .focused($isFocused)
            if !words.isEmpty {
                Button {
                    words = ""
                } label: {
                    Label {
                        Text(.linesSearchClear)
                    } icon: {
                        IconView(.x, size: 18)
                    }
                    .labelStyle(.namedIcon)
                    .frame(minWidth: Size.tap, minHeight: Size.tap)
                    .contentShape(.rect)
                }
                .buttonStyle(.plain)
            }
        }
        .foregroundStyle(.textInk)
        .padding(.leading, 18)
        .padding(.trailing, words.isEmpty ? 18 : Space.xs)
        .frame(minHeight: Size.button)
        .glass(.clear, in: .rect(cornerRadius: Radius.card))
        .contentShape(.rect)
        .onTapGesture { isFocused = true }
        .onAppear { if isReady { isFocused = true } }
    }
}
