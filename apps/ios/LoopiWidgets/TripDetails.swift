import LoopiCore
import LoopiDesign
import SwiftUI

/// The ride bar on a ride, what comes next, and how sure the times are.
struct TripDetails: View {
    let look: TripLook

    var body: some View {
        VStack(alignment: .leading, spacing: Space.xs) {
            if look.trip.kind == .ride {
                RideBar(progress: look.trip.progress, isLive: look.isLive)
            }
            HStack(alignment: .firstTextBaseline, spacing: Space.s) {
                if let next = look.next {
                    Text(next).frame(maxWidth: .infinity, alignment: .leading)
                }
                // Too late for the vehicle, they are there some other time.
                if !look.trip.hasLeft { Text(look.time).layoutPriority(1) }
            }
            .textStyle(.smallBold)
            .lineLimit(1)
            if let status = look.status {
                StatusLabel(status.kind, Text(status.words))
                    .lineLimit(1)
            }
        }
        .accessibilityElement(children: .combine)
    }
}
