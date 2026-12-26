import LoopiCore
import LoopiDesign
import SwiftUI

/// A way to get there: the chosen one large on a card, the others as rows.
struct RouteOption: View {
    let journey: Journey
    let isChosen: Bool
    let now: Date
    /// The time that all the bars stand on.
    let scale: ClosedRange<Date>
    let city: City
    let choose: () -> Void

    @Environment(\.dynamicTypeSize) private var textSize

    var body: some View {
        Button(action: choose) {
            if isChosen { card } else { row }
        }
        .buttonStyle(.row)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: speech))
        .accessibilityAddTraits(isChosen ? [.isButton, .isSelected] : .isButton)
    }

    private var card: some View {
        VStack(alignment: .leading, spacing: Space.s) {
            beside {
                Text(.timeMinutes(journey.minutes))
                    .textStyle(.titleLight)
                Text(.routeBeThere(journey.end.tripTime(in: city, seenAt: now)))
                    .textStyle(.rowBold)
            }
            JourneyBar(journey, isLarge: true)
            RouteStatus(journey: journey, now: now, city: city, saysWhen: true)
            // A way on foot has only one part, and the bar and the minutes tell it.
            if !journey.rides.isEmpty {
                Text(verbatim: journey.summary)
                    .textStyle(.smallSemiBold)
                    .multilineTextAlignment(.leading)
            }
        }
        .padding(Space.l)
        .frame(maxWidth: .infinity, alignment: .leading)
        .glass(.card, in: .rect(cornerRadius: 26))
        .contentShape(.rect)
    }

    private var row: some View {
        VStack(alignment: .leading, spacing: Space.s) {
            beside {
                HStack(spacing: Space.m) {
                    Text(.timeMinutes(journey.minutes))
                        .textStyle(.minutesSmall)
                        .fixedSize()
                    RouteStatus(journey: journey, now: now, city: city, saysWhen: false)
                }
                Text(verbatim: journey.end.tripTime(in: city, seenAt: now))
                    .textStyle(.minutesSmall)
                    .fixedSize()
            }
            JourneyBar(journey, on: scale)
        }
        .multilineTextAlignment(.leading)
        .padding(.horizontal, Space.l)
        .padding(.vertical, Space.s)
        .contentShape(.rect)
    }

    private func beside(@ViewBuilder _ parts: () -> some View) -> some View {
        let layout =
            textSize >= .xxLarge
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: Space.xs))
            : AnyLayout(HStackLayout(alignment: .firstTextBaseline, spacing: Space.s))
        return layout {
            Group(subviews: parts()) { parts in
                parts.first
                if textSize < .xxLarge { Spacer(minLength: 0) }
                parts.dropFirst()
            }
        }
    }

    private var speech: String {
        var words = [String(localized: .timeMinutes(journey.minutes))]
        if let ride = journey.rides.first {
            words += [
                String(localized: .routeLines(journey.lineNames)), ride.status.words,
                ride.leaving(at: now, in: city),
            ]
            if journey.changes > 0 {
                words.append(String(localized: .routeChanges(journey.changes)))
            }
        }
        words += [
            String(localized: .routeBeThere(journey.end.tripTime(in: city, seenAt: now))),
            journey.summary,
        ]
        return words.joined(separator: ", ")
    }
}
