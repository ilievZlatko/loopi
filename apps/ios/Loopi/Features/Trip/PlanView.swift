import LoopiCore
import LoopiDesign
import LoopiStore
import SwiftUI

/// Where from, where to and when. It closes itself once it knows.
struct PlanView: View {
    let city: City
    let done: (Trip) -> Void

    @State private var from: Trip.End
    @State private var to: Trip.End?
    @State private var time: Trip.Time
    @State private var field: PlanField
    @State private var words = ""
    @State private var isPickingTime = false
    @State private var path: [PlanField] = []
    @State private var search = PlaceSearchModel(client: .ofTheApp)
    @State private var attempt = 0
    @Environment(\.dismiss) private var dismiss
    @Environment(\.scenePhase) private var scenePhase
    @Environment(MapModel.self) private var map
    @Environment(RiderLocation.self) private var location

    /// - Parameter trip: The one to change, if there is one.
    init(
        city: City, trip: Trip? = nil, field: PlanField = .to, done: @escaping (Trip) -> Void
    ) {
        self.city = city
        self.done = done
        _from = State(initialValue: trip?.from ?? .rider)
        _to = State(initialValue: trip?.to)
        _time = State(initialValue: trip?.time ?? .now)
        _field = State(initialValue: field)
    }

    var body: some View {
        NavigationStack(path: $path) {
            ScrollView {
                VStack(alignment: .leading, spacing: Space.l) {
                    PlanCard(from: from, to: to, field: $field, words: $words, turn: turn)
                    if isSearching { found } else { suggestions }
                }
                .padding(.horizontal, Space.l)
                .padding(.vertical, Space.s)
                .frame(maxWidth: 640)
                .frame(maxWidth: .infinity)
            }
            .scrollDismissesKeyboard(.immediately)
            .safeAreaInset(edge: .bottom, spacing: 0) { footer }
            .background { AuraBackground() }
            .navigationTitle(Text(.planTitle))
            .toolbarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button {
                        dismiss()
                    } label: {
                        Label {
                            Text(.actionClose)
                        } icon: {
                            Image(icon: .x)
                        }
                    }
                }
                ToolbarItem(placement: .principal) {
                    Text(.planTitle)
                        .textStyle(.headingSmall)
                        .foregroundStyle(.textInk)
                        .fixedSize()
                        .accessibilityAddTraits(.isHeader)
                }
            }
            .navigationDestination(for: PlanField.self) { field in
                PickOnMapView(city: city, action: field == .from ? .pickFrom : .pickTo) {
                    pick(.place(TripPlace($0)), for: field)
                }
            }
        }
        .foregroundStyle(.textInk)
        .sheet(isPresented: $isPickingTime) {
            TripTimeSheet(time: time, city: city) { time = $0 }
                .limitedTextSize()
        }
        .followingRider()
        .onChange(of: field) { words = "" }
        .task(id: Work(words: words, attempt: attempt)) {
            await search.search(words, in: city, near: rider)
        }
        .task(id: scenePhase) {
            guard scenePhase == .active else { return }
            map.open(city)
            await map.loadStops(of: city)
        }
    }

    private var rider: Coordinate? {
        location.position.flatMap { city.contains($0) ? $0 : nil }
    }

    private var isSearching: Bool {
        words.trimmingCharacters(in: .whitespacesAndNewlines).count >= 2
    }

    private var suggestions: some View {
        Group {
            Button {
                isPickingTime = true
            } label: {
                HStack(spacing: Space.s) {
                    IconView(.clock, size: 18, growsLike: .subheadline)
                    Text(verbatim: time.title(in: city))
                    IconView(.caretDown, size: 16, growsLike: .subheadline)
                }
            }
            .buttonStyle(.chip(isSelected: time != .now))
            if canBeRider {
                PlanRider {
                    pick(.rider, for: field)
                }
            }
            PlanPlaces(
                city: city, isFromHereNow: field == .to && from == .rider && time == .now,
                pick: { pick(.place($0), for: field) }, pickOnMap: { path = [field] })
        }
    }

    /// Where the rider is can only be one of the two.
    private var canBeRider: Bool {
        from != .rider && to != .rider
    }

    private var found: some View {
        PlanFound(
            city: city, words: words, phase: search.phase, rider: rider,
            pick: { pick(.place($0), for: field) }, pickOnMap: { path = [field] },
            retry: { attempt += 1 })
    }

    /// For a change that isn't a place: the ends turned, or another time.
    @ViewBuilder private var footer: some View {
        if let to, to != from, !isSearching {
            Button {
                finish(to)
            } label: {
                Text(.planShow)
            }
            .buttonStyle(.main)
            .controlSize(.large)
            .frame(maxWidth: 640)
            .padding(.horizontal, Space.l)
            .padding(.vertical, Space.s)
        }
    }

    private func turn() {
        words = ""
        let start = from
        // Without a goal the rider still has to say where from.
        from = to ?? .rider
        to = start == .rider && to == nil ? nil : start
    }

    private func pick(_ end: Trip.End, for field: PlanField) {
        words = ""
        path = []
        switch field {
        case .from: from = end
        case .to: to = end
        }
        if let to {
            finish(to)
        } else {
            self.field = .to
        }
    }

    private func finish(_ to: Trip.End) {
        done(Trip(from: from, to: to, time: time))
        dismiss()
    }

    private struct Work: Hashable {
        let words: String
        let attempt: Int
    }
}
