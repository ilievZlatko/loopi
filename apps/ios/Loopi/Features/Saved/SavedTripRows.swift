import LoopiCore
import LoopiDesign
import LoopiStore
import SwiftUI

/// The trips the rider saved. A tap plans one again, from now.
struct SavedTripRows: View {
    let trips: [SavedTrip]
    let city: City
    let isChanging: Bool

    @Environment(SavedStore.self) private var saved

    var body: some View {
        VStack(spacing: 0) {
            ForEach(trips) { trip in
                if trip != trips.first { RowLine() }
                HStack(spacing: Space.s) {
                    NavigationLink(value: RoutesPage(trip: trip.trip, city: city)) {
                        row(trip)
                    }
                    .buttonStyle(.row)
                    if isChanging {
                        Button {
                            saved.change { $0.toggle(trip) }
                        } label: {
                            Label {
                                Text(.savedRemove)
                            } icon: {
                                IconView(.trash, size: 20)
                            }
                            .labelStyle(.namedIcon)
                            .frame(minWidth: Size.tap, minHeight: Size.tap)
                            .contentShape(.rect)
                        }
                        .buttonStyle(.plain)
                    }
                }
            }
        }
        .padding(.horizontal, Space.l)
        .glassCard()
    }

    private func row(_ trip: SavedTrip) -> some View {
        HStack(spacing: Space.m) {
            IconView(.pathFill, size: 24)
            VStack(alignment: .leading, spacing: 0) {
                Text(verbatim: trip.to.title).textStyle(.rowBold)
                Text(.savedTripFrom(trip.from.title))
                    .textStyle(.smallSemiBold)
                    .foregroundStyle(.textSub)
            }
            .multilineTextAlignment(.leading)
            .frame(maxWidth: .infinity, alignment: .leading)
            IconView(.caretRight, size: 18)
        }
        .padding(.vertical, Space.m)
        .contentShape(.rect)
        .accessibilityElement(children: .combine)
    }
}
