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
        .task(id: Work(city: city.id, area: nil, isActive: isActive, attempt: attempt)) {
            if isActive { await model.loadStops(of: city) }
        }
        .task(id: Work(city: city.id, area: area, isActive: isActive, attempt: 0)) {
            if isActive, let area { await model.keepVehicles(of: city, in: area) }
        }
    }

    private var markers: MapMarkers {
        MapMarkers(
            stops: model.poles.stops, vehicles: model.vehicles, rider: location.exactPosition,
            chosen: model.chosen)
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
        guard let sight, sight.showsMarkers else { return nil }
        return sight.area
    }

    @ViewBuilder private var note: some View {
        Group {
            if status == .incomplete {
                MapIncompleteLabel { status = .loading }
            } else {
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
                    rider: location.position
                ) { choose(nil) }
                .id(stop.id)
            } else if let vehicle = model.chosenVehicle {
                TimelineView(.periodic(from: .now, by: 5)) { timeline in
                    VehicleCard(
                        vehicle: vehicle, isLive: model.vehicles.contains { $0.id == vehicle.id },
                        now: timeline.date
                    ) { choose(nil) }
                }
                .id(vehicle.id)
            }
        }
        .environment(\.mapCardHeight, max(height * 0.4, 130))
        .padding(.horizontal, Space.l)
        .padding(.bottom, Space.s)
        .transition(reduceMotion ? .opacity : .move(edge: .bottom).combined(with: .opacity))
    }

    private func choose(_ marker: MapMarker?) {
        withAnimation(.snappy(duration: 0.25)) { model.choose(marker) }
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

    private struct Work: Hashable {
        let city: City.ID
        let area: MapArea?
        let isActive: Bool
        let attempt: Int
    }
}
