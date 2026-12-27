import LoopiCore
import LoopiDesign
import SwiftUI

/// "Get off next" or "You're there", with where.
struct BigStep: View {
    let trip: TripGlance

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(trip.title)
                .textStyle(.headingBold)
                .lineLimit(1)
                .minimumScaleFactor(0.7)
                .fixedSize(horizontal: false, vertical: true)
            Group {
                if trip.kind == .arrived {
                    Text(.tripStopTime(trip.destination, trip.clock(trip.end)))
                } else {
                    Text(verbatim: trip.place ?? "")
                }
            }
            .textStyle(.bodySemiBold)
            .lineLimit(1)
            .minimumScaleFactor(0.8)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .combine)
    }
}
