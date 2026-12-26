import LoopiCore
import LoopiDesign
import SwiftUI

/// One departure in a list: the line, where it goes, how sure we are, and when.
struct DepartureRow: View {
    let departure: Departure
    let now: Date
    let timeZone: String

    @Environment(\.dynamicTypeSize) private var textSize

    var body: some View {
        Group {
            if textSize.isAccessibilitySize {
                VStack(alignment: .leading, spacing: Space.xs) {
                    HStack {
                        LineNumber(departure.line)
                        Spacer()
                        time
                    }
                    destination
                }
            } else {
                HStack(spacing: Space.m) {
                    LineNumber(departure.line)
                        .frame(minWidth: 52, alignment: .leading)
                    destination
                    time
                }
            }
        }
        .accessibilityElement(children: .combine)
    }

    private var destination: some View {
        VStack(alignment: .leading, spacing: 1) {
            Text(departure.destination)
                .textStyle(.bodyBold)
                .lineLimit(textSize.isAccessibilitySize ? nil : 2)
            DepartureStatus(departure: departure)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private var time: some View {
        DepartureTime(departure: departure, now: now, timeZone: timeZone)
            .textStyle(.minutesRow)
            .lineLimit(1)
            .fixedSize()
    }
}
