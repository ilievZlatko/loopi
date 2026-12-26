import LoopiCore
import LoopiDesign
import SwiftUI

/// Departures under each other, with the clock.
struct DepartureCard: View {
    let departures: [Departure]
    let timeZone: String

    var body: some View {
        VStack(spacing: 0) {
            ForEach(departures) { departure in
                if departure != departures.first { RowLine() }
                HStack(spacing: Space.m) {
                    LineNumber(departure.line)
                    Text(departure.destination)
                        .textStyle(.bodySemiBold)
                        .frame(maxWidth: .infinity, alignment: .leading)
                    Text(departure.time.clockTime(in: timeZone))
                        .textStyle(.minutesSmall)
                }
                .padding(.vertical, Space.m)
                .accessibilityElement(children: .combine)
            }
        }
        .padding(.horizontal, Space.l)
        .padding(.vertical, Space.xs)
        .glassCard()
    }
}
