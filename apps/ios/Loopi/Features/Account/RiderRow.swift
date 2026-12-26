import LoopiCore
import LoopiDesign
import SwiftUI

/// The rider's circle with two lines of words beside it.
struct RiderRow: View {
    let rider: Rider?
    let title: Text
    let text: Text?
    var leadsOn = false

    var body: some View {
        HStack(spacing: Space.m) {
            RiderCircle(rider: rider)
            VStack(alignment: .leading, spacing: 2) {
                title.textStyle(.rowBold)
                text?
                    .textStyle(.smallSemiBold)
                    .foregroundStyle(.textSub)
            }
            .multilineTextAlignment(.leading)
            .frame(maxWidth: .infinity, alignment: .leading)
            if leadsOn { IconView(.caretRight, size: 18) }
        }
        .padding(.vertical, Space.l)
        .accessibilityElement(children: .combine)
    }
}
