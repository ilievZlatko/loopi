import LoopiCore
import LoopiDesign
import SwiftUI

/// Stops in a card, each leading to its timetable.
struct StopRows: View {
    let stops: [Stop]
    let city: City

    @Environment(MapModel.self) private var map
    @Environment(RiderLocation.self) private var location

    var body: some View {
        VStack(spacing: 0) {
            ForEach(stops) { stop in
                if stop.id != stops.first?.id { RowLine() }
                NavigationLink(
                    value: TimetablePage(stop: stop, ids: map.poles.ids(of: stop.id), city: city)
                ) {
                    HStack(spacing: Space.m) {
                        IconView(.busStop, size: 22)
                        VStack(alignment: .leading, spacing: 0) {
                            Text(stop.name)
                                .textStyle(.bodyBold)
                                .multilineTextAlignment(.leading)
                            // Two stops with the same name stand across the street.
                            if let rider = location.position, city.contains(rider) {
                                StopDistance(walkingMinutes: stop.walkingMinutes(from: rider))
                            }
                        }
                        .frame(maxWidth: .infinity, alignment: .leading)
                        IconView(.caretRight, size: 18)
                    }
                    .padding(.vertical, Space.m)
                    .accessibilityElement(children: .combine)
                }
                .buttonStyle(.row)
            }
        }
        .padding(.horizontal, 18)
        .padding(.vertical, Space.xs)
        .glassCard()
    }
}
