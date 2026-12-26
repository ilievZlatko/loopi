import LoopiAPI
import LoopiCore
import LoopiDesign
import LoopiMap
import SwiftUI

/// The rider moves the map until the pin stands where they mean.
struct PickOnMapView: View {
    let city: City
    /// What the main button says.
    let action: LocalizedStringResource
    let choose: (Place) -> Void

    @State private var focus: MapFocus
    @State private var status = MapStatus.loading
    @State private var sight: MapSight?
    @State private var model = PickedPlace(client: .ofTheApp)
    @State private var opensAtRider = true
    @Environment(MapModel.self) private var map
    @Environment(RiderLocation.self) private var location
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    init(city: City, action: LocalizedStringResource, choose: @escaping (Place) -> Void) {
        self.city = city
        self.action = action
        self.choose = choose
        _focus = State(initialValue: MapFocus(on: city.center))
    }

    var body: some View {
        TransitMap(
            focus: focus, in: .ofTheApp,
            markers: MapMarkers(stops: map.poles.stops, rider: location.exactPosition),
            speech: MapSpeech(
                stop: { String(localized: .mapStopLabel($0.name)) }, vehicle: \.line,
                rider: String(localized: .mapYou)),
            status: $status, choose: goToStop, move: move
        )
        .overlay {
            if status == .loading { ProgressView() }
        }
        .overlay { MapTopFade() }
        .overlay(alignment: .top) {
            if status == .incomplete {
                MapIncompleteLabel { status = .loading }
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
        // The middle of the whole screen, as the map means it.
        .overlay { pin.ignoresSafeArea() }
        .navigationTitle(Text(.pickTitle))
        .toolbarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .principal) {
                Text(.pickHint)
                    .textStyle(.bodyBold)
                    .foregroundStyle(.textInk)
                    .padding(.horizontal, Space.xl)
                    .frame(minHeight: Size.tap)
                    .glass(.sheet, in: .capsule)
                    .fixedSize()
                    .dynamicTypeSize(...DynamicTypeSize.xLarge)
            }
        }
        .toolbarVisibility(.hidden, for: .tabBar)
        .followingRider()
        .onChange(of: location.position, initial: true) {
            guard opensAtRider, let position = location.position, city.contains(position) else {
                return
            }
            opensAtRider = false
            focus = MapFocus(on: position)
        }
        .task(id: sight?.area.center) {
            if let middle = sight?.area.center { await model.look(at: middle, in: city) }
        }
    }

    /// Its point is in the middle, not its own middle.
    private var pin: some View {
        VStack(spacing: 0) {
            PickMarker().frame(maxHeight: .infinity, alignment: .bottom)
            Color.clear.frame(maxHeight: .infinity)
        }
        .allowsHitTesting(false)
    }

    private var card: some View {
        VStack(alignment: .leading, spacing: Space.m) {
            VStack(alignment: .leading, spacing: 2) {
                Text(verbatim: name)
                    .textStyle(.headingBold)
                if let detail {
                    Text(verbatim: detail)
                        .textStyle(.smallSemiBold)
                        .foregroundStyle(.textSub)
                }
            }
            .frame(maxWidth: .infinity, minHeight: 56, alignment: .topLeading)
            .accessibilityElement(children: .combine)
            Button {
                if let place { choose(place) }
            } label: {
                Text(action)
            }
            .buttonStyle(.main)
            .disabled(place == nil)
        }
        .foregroundStyle(.textInk)
        .padding(Space.l)
        .glassCard(.sheet)
        .frame(maxWidth: 480)
        .padding(.horizontal, Space.l)
        .padding(.bottom, Space.s)
    }

    private var name: String {
        switch model.phase {
        case .looking: String(localized: .pickLooking)
        case .outside: String(localized: .pickOutside(city.name(in: .ofTheApp)))
        case .found(let place): place.name
        case .nameless: String(localized: .pickNameless)
        }
    }

    private var detail: String? {
        guard let place else { return nil }
        let far = location.position.flatMap { city.contains($0) ? $0 : nil }.map {
            String(localized: .pickFromYou($0.metres(to: place.location).distanceName))
        }
        let words = [place.address, far].compactMap(\.self).filter { !$0.isEmpty }
        return words.isEmpty ? nil : words.joined(separator: ", ")
    }

    private var place: Place? {
        switch model.phase {
        case .found(let place): place
        case .nameless(let point):
            Place(
                id: "point", name: String(localized: .pickNameless), address: "",
                location: point)
        case .looking, .outside: nil
        }
    }

    private func move(_ sight: MapSight) {
        self.sight = sight
        if sight.isRidersChoice { opensAtRider = false }
    }

    private func goToStop(_ marker: MapMarker?) {
        guard case .stop(let id) = marker, let stop = map.poles.stop(id) else { return }
        focus = MapFocus(on: stop.location, isGliding: !reduceMotion)
    }
}
