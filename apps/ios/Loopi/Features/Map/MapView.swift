import LoopiCore
import LoopiDesign
import LoopiMap
import SwiftUI

/// The stops and live vehicles around the rider, or anywhere else in their city.
struct MapView: View {
    let city: City

    @Environment(MapModel.self) private var model
    @Environment(RiderLocation.self) private var location
    @Environment(\.scenePhase) private var scenePhase
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var route = RouteModel(client: .ofTheApp)
    @State private var status = MapStatus.loading
    @State private var focus: MapFocus
    @State private var sight: MapSight?
    /// Until the rider moves the map or we know where they are.
    @State private var opensAtRider = true
    @State private var attempt = 0
    @State private var height: CGFloat = 0

    init(city: City) {
        self.city = city
        _focus = State(initialValue: MapFocus(on: city.center))
    }

    var body: some View {
        TransitMap(
            focus: focus, in: .ofTheApp, markers: markers, speech: speech, status: $status,
            choose: choose, move: move
        )
        .overlay {
            if status == .loading { ProgressView() }
        }
        .overlay { MapTopFade() }
        .overlay(alignment: .top) { note }
        // Not while a card has the lower half: then the map needs the rest.
        .safeAreaInset(edge: .top, spacing: 0) {
            if model.chosen == nil {
                WhereToBar(city: city, glass: .sheet)
                    .frame(maxWidth: 480)
                    .padding(.horizontal, Space.l)
                    .padding(.top, Space.s)
            }
        }
        .overlay(alignment: .bottom) {
            HStack(alignment: .bottom, spacing: 0) {
                MapCredit()
                Spacer(minLength: 0)
                PositionButton { focus = MapFocus(on: $0, isGliding: true) }
                    .padding(.trailing, Space.l)
                    .padding(.bottom, Space.m)
            }
        }
        .safeAreaInset(edge: .bottom, spacing: 0) { card }
        .onGeometryChange(for: CGFloat.self, of: \.size.height) { height = $0 }
        .followingRider()
        .onChange(of: city, initial: true) { old, new in
            model.open(new)
            guard old.id != new.id else { return }
            opensAtRider = true
            focus = MapFocus(on: new.center)
            openAtRider()
        }
        .onChange(of: location.position, initial: true) { openAtRider() }
        .onChange(of: model.chosen, initial: true) {
            // Somebody who chose something wants to see that, not themselves.
            if model.chosen != nil { opensAtRider = false }
        }
        .onChange(of: Arrival(choice: isWayKnown, count: model.choices), initial: true) {
            showWay()
        }
        .task(id: Following(choice: model.chosen, isActive: isActive)) {
            if isActive { await route.follow(model.chosen) }
        }
        .task(id: Work(city: city.id, area: nil, isActive: isActive, attempt: attempt)) {
            if isActive { await model.loadStops(of: city) }
        }
        .task(id: Work(city: city.id, area: area, isActive: isActive, attempt: 0)) {
            if isActive, let area { await model.keepVehicles(of: city, in: area) }
        }
    }

    private var markers: MapMarkers {
        var markers = MapMarkers(rider: location.exactPosition)
        switch model.chosen {
        case nil:
            markers.stops = model.poles.stops
            markers.vehicles = model.vehicles
        case .stop:
            markers.stops = model.poles.stops
            markers.vehicles = model.vehicles
            markers.chosen = model.chosenStop.map { .stop($0.id) }
        case .vehicle(let ride):
            // Until we know more, as the rider saw it when they chose it.
            let vehicle =
                route.ride?.vehicle ?? model.vehicles.first { $0.id == ride.vehicleID }
            markers.vehicles = vehicle.map { [$0] } ?? []
            markers.route = mapRoute
            markers.chosen = .vehicle(ride.vehicleID)
        case .line:
            markers.vehicles = route.vehicles
            markers.route = mapRoute
        }
        return markers
    }

    private var mapRoute: MapRoute? {
        route.direction.map {
            MapRoute(
                path: $0.route, stops: $0.stops.map(\.stop), boarding: boarding,
                boardingName: String(localized: .mapRideYours))
        }
    }

    private var boarding: Stop? {
        guard case .vehicle(let ride) = model.chosen else { return nil }
        return route.ride?.boarding(at: ride.pole, near: location.position)?.stop
    }

    /// The choice whose way has just come: the moment to bring it on the screen.
    /// After that the rider moves the map.
    private var isWayKnown: MapChoice? {
        route.direction == nil ? nil : model.chosen
    }

    private func showWay() {
        switch isWayKnown {
        case nil, .stop: return
        case .line:
            if let way = route.direction { focus = MapFocus(showing: way.route.points) }
        case .vehicle:
            guard let vehicle = route.ride?.vehicle, let boarding else { return }
            focus = MapFocus(showing: [vehicle.location, boarding.location])
        }
    }

    private var speech: MapSpeech {
        MapSpeech(
            stop: { String(localized: .mapStopLabel($0.name)) },
            vehicle: { String(localized: .nowDepartureLabel($0.line, $0.destination)) },
            rider: String(localized: .mapYou))
    }

    private var isActive: Bool { scenePhase == .active }

    /// Where to look for vehicles.
    private var area: MapArea? {
        guard model.chosen?.lineID == nil, let sight, sight.showsMarkers else { return nil }
        return sight.area
    }

    @ViewBuilder private var note: some View {
        Group {
            if status == .incomplete {
                MapIncompleteLabel { status = .loading }
            } else if model.chosen?.lineID == nil {
                MapNote(
                    city: city, sight: sight, model: model,
                    zoomIn: {
                        if let sight { focus = MapFocus(on: sight.area.center, isGliding: true) }
                    },
                    retryStops: { attempt += 1 })
            }
        }
        .frame(maxWidth: 480)
        .padding(.horizontal, Space.l)
        .padding(.top, Space.s)
    }

    @ViewBuilder private var card: some View {
        Group {
            if let stop = model.chosenStop {
                StopCard(
                    stop: stop, ids: model.poles.ids(of: stop.id), city: city,
                    rider: location.position, follow: { choose(.vehicle($0) as MapChoice) }
                ) { choose(nil as MapChoice?) }
                .id(stop.id)
            } else if case .vehicle(let ride) = model.chosen {
                RideCard(ride: ride, route: route, city: city, rider: location.position) {
                    choose(nil as MapChoice?)
                }
                .id(ride)
            } else if case .line(let way) = model.chosen {
                LineCard(way: way, route: route, city: city) { choose(nil as MapChoice?) }
                    .id(way)
            }
        }
        .environment(\.mapCardHeight, max(height * 0.5, 130))
        .padding(.horizontal, Space.l)
        .padding(.bottom, Space.s)
        .transition(reduceMotion ? .opacity : .move(edge: .bottom).combined(with: .opacity))
    }

    private func choose(_ marker: MapMarker?) {
        switch marker {
        case nil: choose(nil as MapChoice?)
        case .stop(let id): choose(.stop(model.poles.stop(id)?.id ?? id) as MapChoice)
        case .vehicle(let id):
            if case .vehicle(let ride) = model.chosen, ride.vehicleID == id { return }
            guard let vehicle = markers.vehicles.first(where: { $0.id == id }) else { return }
            choose(.vehicle(.init(vehicle)) as MapChoice)
        }
    }

    private func choose(_ choice: MapChoice?) {
        withAnimation(.snappy(duration: 0.25)) { model.choose(choice) }
    }

    private func move(_ sight: MapSight) {
        self.sight = sight
        if sight.isRidersChoice { opensAtRider = false }
    }

    private func openAtRider() {
        guard opensAtRider, let position = location.position, city.contains(position) else {
            return
        }
        opensAtRider = false
        focus = MapFocus(on: position)
    }

    private struct Arrival: Hashable {
        let choice: MapChoice?
        let count: Int
    }

    private struct Following: Hashable {
        let choice: MapChoice?
        let isActive: Bool
    }

    private struct Work: Hashable {
        let city: City.ID
        let area: MapArea?
        let isActive: Bool
        let attempt: Int
    }
}
