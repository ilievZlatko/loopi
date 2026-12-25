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
        let isOffline = error == .offline
        VStack(spacing: Space.l) {
            IconView(isOffline ? .wifiSlash : .warningFill, size: 40, growsLike: .title)
            VStack(spacing: Space.s) {
                Text(isOffline ? .errorOfflineTitle : .errorUnavailableTitle)
                    .textStyle(.headingBold)
                    .accessibilityAddTraits(.isHeader)
                Text(isOffline ? .errorOfflineText : .errorUnavailableText)
                    .textStyle(.bodyText)
                    .foregroundStyle(.textSub)
            }
            .multilineTextAlignment(.center)
            Button(.actionRetry, action: retry)
                .buttonStyle(.main)
        }
        .padding(Space.xl)
        .frame(maxWidth: .infinity)
        .glassCard()
    }
}
