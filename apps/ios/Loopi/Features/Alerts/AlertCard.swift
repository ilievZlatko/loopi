import LoopiCore
import LoopiDesign
import SwiftUI

/// One alert in the list: which lines, what happens, and how its text begins.
struct AlertCard: View {
    let alert: ServiceAlert
    let city: City

    /// A city's text can be as long as two pages.
    private static let lines = 4
    /// As much as VoiceOver reads of it, in letters.
    private static let spoken = 160

    var body: some View {
        VStack(alignment: .leading, spacing: Space.m) {
            if !alert.lines.isEmpty { AlertLines(alert: alert) }
            HStack(alignment: .top, spacing: Space.s) {
                IconView(alert.effect.icon, size: 22, growsLike: .title3)
                Text(alert.effect.title)
                    .textStyle(.headingSmall)
                    .frame(maxWidth: .infinity, alignment: .leading)
                IconView(.caretRight, size: 18)
            }
            Text(alert.spokenText)
                .textStyle(.bodyText)
                .foregroundStyle(.textSub)
                .lineLimit(Self.lines)
                .accessibilityLabel(Text(alert.spokenText(upTo: Self.spoken)))
            AlertDetails(alert: alert, city: city)
        }
        .multilineTextAlignment(.leading)
        .foregroundStyle(.textInk)
        .padding(18)
        .frame(maxWidth: .infinity, alignment: .leading)
        .glassCard()
        .contentShape(.rect(cornerRadius: Radius.card))
        .accessibilityElement(children: .combine)
    }
}
