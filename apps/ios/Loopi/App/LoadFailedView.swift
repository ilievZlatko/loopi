import LoopiCore
import LoopiDesign
import SwiftUI

/// Stands where the content would be when it couldn't be loaded.
struct LoadFailedView: View {
    let error: LoopiError
    /// Starts loading again. The work belongs to the screen: this view is gone
    /// as soon as it starts, and a task of its own would be cancelled with it.
    let retry: () -> Void

    var body: some View {
        VStack(spacing: Space.l) {
            IconView(error.icon, size: 40, growsLike: .title)
            VStack(spacing: Space.s) {
                Text(error.title)
                    .textStyle(.headingBold)
                    .accessibilityAddTraits(.isHeader)
                Text(error.text)
                    .textStyle(.bodyText)
                    .foregroundStyle(.textSub)
            }
            .multilineTextAlignment(.center)
            // Asking again doesn't bring back what the city has taken away.
            if !error.isNotInTimetable {
                Button(.actionRetry, action: retry)
                    .buttonStyle(.main)
            }
        }
        .padding(Space.xl)
        .frame(maxWidth: .infinity)
        .glassCard()
    }
}
