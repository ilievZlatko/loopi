import LoopiDesign
import SwiftUI

/// Stands where the alerts would be: the city has none, or we can't know.
struct AlertsNone: View {
    let icon: Icon
    let title: LocalizedStringResource
    let text: LocalizedStringResource

    var body: some View {
        VStack(spacing: Space.s) {
            IconView(icon, size: 40, growsLike: .title)
                .padding(.bottom, Space.xs)
            Text(title)
                .textStyle(.headingBold)
                .accessibilityAddTraits(.isHeader)
            Text(text)
                .textStyle(.bodyText)
                .foregroundStyle(.textSub)
        }
        .multilineTextAlignment(.center)
        .padding(Space.xl)
        .frame(maxWidth: .infinity)
        .glassCard()
    }
}
