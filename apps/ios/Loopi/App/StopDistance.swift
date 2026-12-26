import LoopiDesign
import SwiftUI

/// How far the stop is on foot. Without the rider's position, only that it is
/// in the centre.
struct StopDistance: View {
    let walkingMinutes: Int?

    var body: some View {
        HStack(spacing: Space.xs) {
            IconView(
                walkingMinutes == nil ? .mapPinFill : .personSimpleWalkFill, size: 17,
                growsLike: .subheadline)
            Group {
                if let walkingMinutes {
                    Text(.nowWalk(walkingMinutes))
                } else {
                    Text(.nowCenter)
                }
            }
            .textStyle(.smallSemiBold)
        }
        .foregroundStyle(.textSub)
        .accessibilityElement(children: .combine)
    }
}
