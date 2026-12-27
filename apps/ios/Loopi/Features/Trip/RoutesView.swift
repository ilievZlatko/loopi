import LoopiCore
import LoopiDesign
import LoopiMap
import LoopiStore
import SwiftUI

/// The ways to get somewhere, on the map and one under the other.
struct RoutesView: View {
    let city: City

    @State private var trip: Trip
    @State private var model = RoutesModel(client: .ofTheApp)
    @State private var order = JourneyOrder.best
    @State private var chosen: Journey.ID?
    @State private var editing: PlanField?
    @State private var isPickingTime = false
    @State private var attempt = 0
    @State private var width: CGFloat = 0
    @Environment(RiderLocation.self) private var location
    @Environment(RecentStore.self) private var recent
    @Environment(\.scenePhase) private var scenePhase

    init(page: RoutesPage) {
        city = page.city
        _trip = State(initialValue: page.trip)
    }

    var body: some View {
        content
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .onGeometryChange(for: CGFloat.self, of: \.size.width) { width = $0 }
            .background { AuraBackground() }
            .navigationTitle(Text(.routesTitle(trip.to.title)))
            .toolbarTitleDisplayMode(.inline)
            .toolbar {
                TripTitle(
                    trip: trip, width: max(0, width - 2 * Space.l - 2 * Size.button),
                    edit: { editing = .to }, turn: { trip = trip.turned })
            }
            .toolbarVisibility(.hidden, for: .tabBar)
            .fullScreenCover(item: $editing) { field in
                PlanView(city: city, trip: trip, field: field) { trip = $0 }
                    .limitedTextSize()
            }
            .sheet(isPresented: $isPickingTime) {
                TripTimeSheet(time: trip.time, city: city) { trip.time = $0 }
                    .limitedTextSize()
            }
            .followingRider()
            .onChange(of: trip, initial: true) { old, new in
                if let place = new.to.place { recent.change { $0.add(place, in: city.id) } }
                guard old != new else { return }
                model.startOver()
                chosen = nil
            }
            .task(
                id: Work(
                    trip: trip, isKnown: ends != nil, isActive: scenePhase == .active,
                    attempt: attempt)
            ) {
                guard scenePhase == .active, ends != nil else { return }
                await model.keepUpdating(at: trip.time) { ends }
            }
    }

    private var ends: RoutesModel.Ends? {
        if case .known(let ends) = trip.ends(in: city, for: location) { ends } else { nil }
    }

    @ViewBuilder private var content: some View {
        switch trip.ends(in: city, for: location) {
        case .notAsked: askForPosition
        case .unknown:
            NoStart(title: .routesUnknownTitle, text: .routesUnknownText, choose: chooseStart)
        case .riderIsOutside:
            NoStart(
                title: .routesOutsideTitle(city.name(in: .ofTheApp)), text: .routesOutsideText,
                choose: chooseStart)
        case .looking: routes(nil, ends: nil)
        case .known(let ends): answer(between: ends)
        }
    }

    private func chooseStart() {
        editing = trip.from == .rider ? .from : .to
    }

    private var askForPosition: some View {
        EmptyScreen(
            icon: .navigationArrowFill, title: Text(.routesAskTitle), text: .routesAskText
        ) {
            Button(.nowPlaceAskAction) {
                // Not the screen's own task: this part is gone once the rider has answered.
                Task { await location.ask() }
            }
            .buttonStyle(.main)
            Button(.routesStart, action: chooseStart)
                .buttonStyle(.quiet)
        }
    }

    @ViewBuilder private func answer(between ends: RoutesModel.Ends) -> some View {
        switch model.phase {
        case .loading:
            routes(nil, ends: ends)
        case .failed(let error) where error.isNotWithinOneCity:
            EmptyScreen(
                icon: .compassFill, title: Text(.routesFarTitle), text: .routesFarText
            ) {
                Button(.routesChange) { editing = .to }
                    .buttonStyle(.main)
            }
        case .failed(let error):
            LoadFailedView(error: error) {
                model.startOver()
                attempt += 1
            }
            .padding(Space.l)
        case .loaded(let answer):
            if answer.all.isEmpty { nothing } else { routes(answer, ends: ends) }
        }
    }

    private var nothing: some View {
        NoRoutes(
            pickTime: { isPickingTime = true }, change: { editing = .to })
    }

    private func routes(_ answer: Journeys?, ends: RoutesModel.Ends?) -> some View {
        RoutesMap(
            trip: trip, city: city, answer: answer, ends: ends, refreshError: model.refreshError,
            order: $order, chosen: $chosen
        ) {
            isPickingTime = true
        } retry: {
            model.startOver()
            attempt += 1
        }
    }

    private struct Work: Hashable {
        let trip: Trip
        let isKnown: Bool
        let isActive: Bool
        let attempt: Int
    }
}
