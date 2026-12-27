import LoopiCore
import LoopiDesign
import LoopiStore
import SwiftUI

/// "You're there": how the trip went, and what the rider may want next.
struct ArrivedView: View {
    let arrival: TripModel.Arrival
    let planBack: (Trip, City) -> Void

    @Environment(TripModel.self) private var trips
    @Environment(SavedStore.self) private var saved

    var body: some View {
        ScrollView {
            VStack(spacing: Space.xl) {
                BusOrb(diameter: 180, isHappy: true)
                VStack(spacing: Space.xs) {
                    Text(.tripThere)
                        .textStyle(.minutesMedium)
                        .accessibilityAddTraits(.isHeader)
                    Text(
                        .tripStopTime(
                            arrival.trip.to.title,
                            arrival.at.clockTime(in: arrival.city.timeZone))
                    )
                    .textStyle(.rowBold)
                }
                .multilineTextAlignment(.center)
                facts
            }
            .padding(.horizontal, Space.l)
            .padding(.vertical, Space.xl)
            .frame(maxWidth: 480)
            .frame(maxWidth: .infinity)
        }
        .defaultScrollAnchor(.center, for: .alignment)
        .scrollBounceBehavior(.basedOnSize)
        .safeAreaInset(edge: .bottom, spacing: 0) { buttons }
        .background { AuraBackground() }
    }

    private var facts: some View {
        VStack(spacing: 0) {
            fact(
                Text(.timeMinutes(max(1, Int((arrival.summary.seconds / 60).rounded())))),
                .tripDoor)
            RowLine()
            fact(Text(verbatim: arrival.summary.metres.distanceName), .tripTravelled)
            if !arrival.journey.rides.isEmpty {
                RowLine()
                fact(onTime, .routeLines(arrival.journey.lineNames))
            }
        }
        .padding(.horizontal, Space.l)
        .glassCard()
    }

    private var onTime: Text {
        if arrival.summary.minutesLate >= LiveStatus.late {
            Text(.statusLate(arrival.summary.minutesLate))
        } else if arrival.summary.minutesEarly >= LiveStatus.late {
            Text(.tripEarly(arrival.summary.minutesEarly))
        } else {
            Text(.tripOnTime)
        }
    }

    private func fact(_ value: Text, _ name: LocalizedStringResource) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: Space.m) {
            value.textStyle(.minutesRow)
            Text(name)
                .textStyle(.smallSemiBold)
                .foregroundStyle(.textSub)
                .frame(maxWidth: .infinity, alignment: .trailing)
                .multilineTextAlignment(.trailing)
        }
        .padding(.vertical, Space.m)
        .accessibilityElement(children: .combine)
    }

    private var buttons: some View {
        VStack(spacing: Space.s) {
            if let trip = SavedTrip(arrival.trip, arrival.journey, in: arrival.city.id) {
                ViewThatFits(in: .horizontal) {
                    HStack(spacing: Space.s) { more(trip) }
                    VStack(spacing: Space.s) { more(trip) }
                }
                .buttonStyle(.quiet(on: .sheet))
            }
            Button(.planTimeDone, action: trips.closeArrival)
                .buttonStyle(.main)
        }
        .controlSize(.large)
        .frame(maxWidth: 480)
        .padding(.horizontal, Space.l)
        .padding(.vertical, Space.s)
    }

    @ViewBuilder private func more(_ trip: SavedTrip) -> some View {
        let isSaved = saved.items.contains(trip)
        Button {
            saved.change { $0.toggle(trip) }
        } label: {
            Text(isSaved ? .tripSaved : .tripSave).lineLimit(1)
        }
        Button {
            trips.closeArrival()
            planBack(Trip(from: .rider, to: .place(trip.from)), arrival.city)
        } label: {
            Text(.tripBack).lineLimit(1)
        }
    }
}
