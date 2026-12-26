import LoopiCore
import LoopiDesign
import SwiftUI

/// The stops and places that a search found.
struct PlanFound: View {
    let city: City
    let words: String
    let phase: PlaceSearchModel.Phase
    let rider: Coordinate?
    let pick: (TripPlace) -> Void
    let pickOnMap: () -> Void
    let retry: () -> Void

    @Environment(MapModel.self) private var map

    /// More of them would hide the places below.
    private static let mostStops = 3

    /// Farther than this nobody thinks of walking, in minutes.
    private static let longestWalk = 30

    var body: some View {
        // The stops are on the phone, so they come first and also offline.
        let stops = LineSearch(words).goals(in: map.poles.stops, limit: Self.mostStops)
        VStack(alignment: .leading, spacing: Space.l) {
            if !stops.isEmpty {
                section(.linesStops) {
                    ForEach(stops) { stop in
                        if stop.id != stops.first?.id { RowLine() }
                        row(TripPlace(stop), detail: walk(to: stop))
                    }
                }
            }
            switch phase {
            case .waiting, .searching:
                ProgressView()
                    .frame(maxWidth: .infinity, minHeight: 90)
            case .failed(let error):
                NoteView(
                    icon: error.icon, text: Text(error.title), action: (.actionRetry, retry))
            case .found(let places):
                if !places.isEmpty {
                    section(.planPlaces) {
                        ForEach(places) { place in
                            if place.id != places.first?.id { RowLine() }
                            row(
                                TripPlace(place),
                                detail: place.address.isEmpty ? nil : place.address)
                        }
                    }
                } else if stops.isEmpty {
                    nothing
                }
            }
        }
    }

    private func section(
        _ title: LocalizedStringResource, @ViewBuilder rows: () -> some View
    ) -> some View {
        VStack(alignment: .leading, spacing: Space.s) {
            LinesHeading(text: title)
            VStack(spacing: 0) { rows() }
                .padding(.horizontal, 18)
                .padding(.vertical, Space.xs)
                .glassCard()
        }
    }

    private func row(_ place: TripPlace, detail: String?) -> some View {
        Button {
            pick(place)
        } label: {
            PlanRow(
                place: place, detail: detail.map(PlanRow.Detail.words),
                end: rider.map { Text(verbatim: $0.metres(to: place.location).distanceName) })
        }
        .buttonStyle(.row)
    }

    private func walk(to stop: Stop) -> String? {
        guard let minutes = rider.map(stop.walkingMinutes(from:)), minutes <= Self.longestWalk
        else { return nil }
        return String(localized: .nowWalk(minutes))
    }

    private var nothing: some View {
        VStack(spacing: Space.l) {
            Orb(.magnifyingGlass)
            VStack(spacing: Space.s) {
                Text(.planNoneTitle(words.trimmingCharacters(in: .whitespacesAndNewlines)))
                    .textStyle(.headingBold)
                    .accessibilityAddTraits(.isHeader)
                Text(.planNoneText)
                    .textStyle(.bodyText)
                    .foregroundStyle(.textSub)
            }
            .multilineTextAlignment(.center)
            Button(.pickTitle, action: pickOnMap)
                .buttonStyle(.main)
                .frame(maxWidth: 480)
        }
        .padding(.top, Space.l)
        .frame(maxWidth: .infinity)
    }
}
