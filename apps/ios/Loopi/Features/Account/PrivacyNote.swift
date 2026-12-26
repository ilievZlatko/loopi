import LoopiDesign
import SwiftUI

/// What the account keeps, in one sentence, before the rider makes one.
struct PrivacyNote: View {
    var body: some View {
        Text(.accountPrivacy)
            .textStyle(.captionSemiBold)
            .foregroundStyle(.textSub)
            .multilineTextAlignment(.center)
            .padding(.horizontal, Space.xl)
    }
}
