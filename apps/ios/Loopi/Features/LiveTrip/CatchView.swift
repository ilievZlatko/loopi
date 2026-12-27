import LoopiCore
import LoopiDesign
import SwiftUI

/// Where the rider gets off: the stops ahead of the vehicle they catch.
struct CatchView: View {
    let ride: CatchRide
    let choose: (TripRequest) -> Void

    @State private var model = CatchModel(client: .ofTheApp)
    @State private var attempt = 0
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Space.l) {
                header
                content
            }
            .padding(Space.l)
            .padding(.top, Space.s)
        }
        .background { AuraBackground() }
        .foregroundStyle(.textInk)
        .presentationDetents([.medium, .large])
        .presentationDragIndicator(.visible)
        .task(id: attempt) { await model.load(ride) }
    }

    private var header: some View {
        HStack(alignment: .top, spacing: Space.m) {
            VStack(alignment: .leading, spacing: Space.s) {
                Text(.tripWhereOff)
                    .textStyle(.headingBold)
                    .accessibilityAddTraits(.isHeader)
                HStack(spacing: Space.s) {
                    LineNumber(ride.departure.line)
                    VStack(alignment: .leading, spacing: 0) {
                        Text(.mapVehicleTo(ride.departure.destination)).textStyle(.bodySemiBold)
                        Text(
                            .tripStopTime(
                                ride.stop.name,
                                ride.departure.time.clockTime(in: ride.city.timeZone))
                        )
                        .textStyle(.captionSemiBold)
                        .foregroundStyle(.textSub)
                    }
                }
                .accessibilityElement(children: .combine)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            Button {
                dismiss()
            } label: {
                Label {
                    Text(.actionClose)
                } icon: {
                    IconView(.x, size: 22)
                }
            }
            .buttonStyle(.round)
        }
    }

    @ViewBuilder private var content: some View {
        switch model.phase {
        case .loading:
            ProgressView().frame(maxWidth: .infinity, minHeight: 200)
        case .nowhere:
            NoteView(icon: .infoFill, text: Text(.tripGone))
        case .failed(let error):
            LoadFailedView(error: error) { attempt += 1 }
        case .loaded(let line, let direction, let pole, let latest):
            stops(after: pole, on: direction, of: line, following: latest)
        }
    }

    private func stops(
        after pole: [Stop.ID], on direction: LineDirection, of line: LineDay,
        following latest: VehicleRide?
    ) -> some View {
        let stops = direction.stops(after: pole)
        return LazyVStack(spacing: 0) {
            ForEach(stops) { stop in
                if stop.id != stops.first?.id { RowLine() }
                Button {
                    pick(stop, from: pole, on: direction, of: line, following: latest)
                } label: {
                    HStack(spacing: Space.m) {
                        Text(verbatim: stop.name)
                            .textStyle(.bodySemiBold)
                            .multilineTextAlignment(.leading)
                            .frame(maxWidth: .infinity, alignment: .leading)
                        IconView(.caretRight, size: 18)
                    }
                    .frame(minHeight: Size.button)
                    .contentShape(.rect)
                }
                .buttonStyle(.row)
            }
        }
        .padding(.horizontal, Space.l)
        .glassCard()
    }

    private func pick(
        _ stop: Stop, from pole: [Stop.ID], on direction: LineDirection, of line: LineDay,
        following latest: VehicleRide?
    ) {
        guard
            let journey = Journey(
                catching: ride.departure, at: pole, to: stop.id, on: direction,
                following: latest),
            let from = journey.rides.first?.from
        else { return }
        choose(
            TripRequest(
                journey: journey,
                trip: Trip(from: .place(TripPlace(from)), to: .place(TripPlace(stop))),
                city: ride.city, isFromEndedTimetable: line.isFromEndedTimetable))
        dismiss()
    }
}
