import LoopiCore
import LoopiDesign
import SwiftUI

/// What the rider does now: under the trip's map, and above the menu on every tab.
struct LiveTripCard: View {
    let trip: TripGlance
    /// Above the menu a very large text leaves no room for what comes next.
    var isDocked = false

    @Environment(\.dynamicTypeSize) private var textSize

    var body: some View {
        VStack(alignment: .leading, spacing: Space.s) {
            let row =
                textSize >= .xxLarge
                ? AnyLayout(VStackLayout(alignment: .leading, spacing: Space.xs))
                : AnyLayout(HStackLayout(alignment: .firstTextBaseline, spacing: Space.s))
            row {
                Text(isRiding ? trip.next ?? trip.title : trip.title)
                    .textStyle(.rowBold)
                    .lineLimit(2)
                    .fixedSize(horizontal: false, vertical: true)
                    .frame(maxWidth: .infinity, alignment: .leading)
                HStack(alignment: .firstTextBaseline, spacing: Space.s) {
                    if isRiding, trip.hasRide {
                        StatusLabel(trip.status.kind, Text(trip.status.words))
                    }
                    MinutesText(
                        minutesLeft: Double(
                            isRiding ? trip.nextStopMinutes ?? trip.minutes : trip.minutes)
                    )
                    .textStyle(.minutesRow)
                }
                .fixedSize()
            }
            if isRiding {
                RideBar(progress: trip.progress, isLive: trip.isLive)
            } else if let next = trip.next {
                WrapLayout(spacing: Space.m) {
                    if !isDocked || !textSize.isAccessibilitySize {
                        Text(next).textStyle(.smallSemiBold)
                    }
                    if trip.hasRide {
                        StatusLabel(trip.status.kind, Text(trip.status.words))
                    }
                }
            }
        }
        .foregroundStyle(.textInk)
        .padding(Space.l)
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .combine)
    }

    private var isRiding: Bool { trip.kind == .ride || trip.kind == .getOffNext }
}
