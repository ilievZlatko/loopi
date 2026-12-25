import SwiftUI

/// What the main and the quiet button share: size, words, and how they look
/// when switched off or pressed.
struct PillLabel<Surface: View>: View {
    let configuration: ButtonStyleConfiguration
    let ink: AuraColor
    @ViewBuilder let surface: Surface

    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.controlSize) private var controlSize

    var body: some View {
        configuration.label
            .textStyle(.bodyBold)
            .multilineTextAlignment(.center)
            .foregroundStyle(isEnabled ? ink : .textSub)
            .padding(.horizontal, Space.xl)
            .padding(.vertical, Space.s)
            .frame(maxWidth: .infinity, minHeight: controlSize == .large ? Size.button : Size.round)
            .background {
                if isEnabled { surface } else { Capsule().fill(.surfaceLine) }
            }
            .contentShape(.capsule)
            .pressFeedback(configuration.isPressed)
    }
}
