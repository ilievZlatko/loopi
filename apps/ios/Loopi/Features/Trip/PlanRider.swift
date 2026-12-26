import LoopiDesign
import SwiftUI

/// Starts or ends the trip where the rider is.
struct PlanRider: View {
    let pick: () -> Void

    var body: some View {
        Button(action: pick) {
            HStack(spacing: Space.m) {
                IconView(.navigationArrowFill, size: 22)
                Text(.planRider)
                    .textStyle(.rowBold)
                    .frame(maxWidth: .infinity, alignment: .leading)
            }
            .padding(.horizontal, 18)
            .frame(minHeight: Size.button)
            .contentShape(.rect)
        }
        .buttonStyle(.row)
        .glassCard()
    }
}
