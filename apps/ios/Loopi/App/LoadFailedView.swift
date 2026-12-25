import LoopiCore
import SwiftUI

/// Stands where the content would be when it couldn't be loaded.
struct LoadFailedView: View {
    let error: LoopiError
    /// Starts loading again. The work belongs to the screen: this view is gone
    /// as soon as it starts, and a task of its own would be cancelled with it.
    let retry: () -> Void

    var body: some View {
        ContentUnavailableView {
            if error == .offline {
                Label(.errorOfflineTitle, systemImage: "wifi.slash")
            } else {
                Label(.errorUnavailableTitle, systemImage: "exclamationmark.triangle")
            }
        } description: {
            Text(error == .offline ? .errorOfflineText : .errorUnavailableText)
        } actions: {
            Button(.actionRetry, action: retry)
                .buttonStyle(.borderedProminent)
        }
    }
}
