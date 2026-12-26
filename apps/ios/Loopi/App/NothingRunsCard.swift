import LoopiDesign
import SwiftUI

/// Stands where a day's times would be when there are none.
struct NothingRunsCard: View {
    let title: LocalizedStringResource
    let text: LocalizedStringResource

    var body: some View {
        VStack(spacing: Space.s) {
            IconView(.calendarBlank, size: 40, growsLike: .title)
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
