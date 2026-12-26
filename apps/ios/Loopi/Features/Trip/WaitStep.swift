import LoopiDesign
import SwiftUI

/// A change at the same stop.
struct WaitStep: View {
    let minutes: Int
    let clock: CGFloat

    var body: some View {
        StepRow(clock: clock) {
            Color.clear
        } words: {
            VStack(alignment: .leading, spacing: 2) {
                Text(.routeChangeHere)
                    .textStyle(.rowBold)
                if minutes > 0 {
                    HStack(spacing: Space.xs) {
                        IconView(.clock, size: 17, growsLike: .subheadline)
                        Text(.routeWait(minutes)).textStyle(.smallSemiBold)
                    }
                    .foregroundStyle(.textSub)
                }
            }
            .accessibilityElement(children: .combine)
        }
    }
}
