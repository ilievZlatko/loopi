import LoopiDesign
import SwiftUI

/// What is wrong with a field, right under it. VoiceOver says it when it comes.
struct ProblemLabel: View {
    let text: LocalizedStringResource

    var body: some View {
        HStack(alignment: .firstTextBaseline, spacing: 6) {
            IconView(.warningFill, size: 16, growsLike: .footnote)
                .alignmentGuide(.firstTextBaseline) { $0[.bottom] - 3 }
            Text(text).textStyle(.smallSemiBold)
        }
        .foregroundStyle(.textInk)
        .padding(.horizontal, Space.s)
        .accessibilityElement(children: .combine)
        .onAppear {
            AccessibilityNotification.Announcement(String(localized: text)).post()
        }
    }
}
