import LoopiCore
import LoopiDesign
import SwiftUI

/// A stop nearby: its name, where its vehicles go, and how far it is.
struct StopRow: View {
    let nearby: NearbyStop
    let isNearRider: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 3) {
            Text(nearby.stop.name)
                .textStyle(.headingSmall)
            if !nearby.destinations.isEmpty {
                Text(.nowStopsTo(nearby.destinations.prefix(3).joined(separator: ", ")))
                    .textStyle(.smallSemiBold)
                    .foregroundStyle(.textSub)
            }
            if isNearRider {
                StopDistance(walkingMinutes: nearby.walkingMinutes)
            }
        }
        .multilineTextAlignment(.leading)
    }
}
