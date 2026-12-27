import LoopiDesign
import SwiftUI

/// A few words as big as the longest of them fits in one line.
struct BigWords: View {
    let text: String

    var body: some View {
        ViewThatFits(in: .horizontal) {
            words(.shout)
            words(.minutesLarge)
            words(.minutesMedium)
            words(.titleLight)
        }
    }

    private func words(_ style: AuraText) -> some View {
        ZStack {
            // Asks for the room of the longest word; the text itself wraps.
            VStack(spacing: 0) {
                ForEach(text.split(separator: " "), id: \.self) {
                    Text(verbatim: String($0)).fixedSize()
                }
            }
            .frame(height: 0)
            .hidden()
            .accessibilityHidden(true)
            Text(verbatim: text)
                .fixedSize(horizontal: false, vertical: true)
                .frame(idealWidth: 0, maxWidth: .infinity)
        }
        .textStyle(style)
        .multilineTextAlignment(.center)
    }
}
