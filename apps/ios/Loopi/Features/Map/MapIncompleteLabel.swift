import LoopiDesign
import SwiftUI

/// Says that the map isn't all there. A tap tries again.
struct MapIncompleteLabel: View {
    let retry: () -> Void

    var body: some View {
        Button(action: retry) {
            HStack(spacing: Space.m) {
                IconView(.warningFill, size: 20)
                VStack(alignment: .leading, spacing: 0) {
                    Text(.mapIncomplete)
                        .textStyle(.smallSemiBold)
                        .foregroundStyle(.textSub)
                    Text(.actionRetry)
                        .textStyle(.bodyBold)
                }
                .multilineTextAlignment(.leading)
            }
            .padding(.horizontal, Space.l)
            .padding(.vertical, Space.s)
            .glass(.sheet, in: .rect(cornerRadius: Radius.card))
        }
        .buttonStyle(.plain)
        .padding(.horizontal, Space.l)
    }
}
