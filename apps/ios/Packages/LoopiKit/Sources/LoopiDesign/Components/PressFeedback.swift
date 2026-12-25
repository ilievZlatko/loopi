import SwiftUI

extension View {
    /// Shows that a finger is on it. Paler and not smaller: with a scaleEffect
    /// SwiftUI cuts words that stand at a fraction of a pixel ("Faste…").
    func pressFeedback(_ isPressed: Bool) -> some View {
        opacity(isPressed ? 0.7 : 1)
            .animation(.easeOut(duration: 0.12), value: isPressed)
    }
}
