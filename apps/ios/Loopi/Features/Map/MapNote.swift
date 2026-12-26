import LoopiCore
import LoopiDesign
import LoopiMap
import LoopiStore
import SwiftUI

/// Why the map doesn't show what the rider expects: the first reason only.
struct MapNote: View {
    let city: City
    let sight: MapSight?
    let model: MapModel
    let zoomIn: () -> Void
    let retryStops: () -> Void

    @Environment(CitiesModel.self) private var cities
    @Environment(Preferences.self) private var preferences

    var body: some View {
        if let sight {
            if let other = otherCity(at: sight.area.center) {
                NoteView(
                    icon: .compassFill, text: Text(.mapPlaceOther(other.name(in: .ofTheApp))),
                    glass: .sheet, action: (.nowPlaceOtherAction, { preferences.choose(other) }))
            } else if !sight.showsMarkers {
                NoteView(
                    icon: .magnifyingGlass, text: Text(.mapFar), glass: .sheet,
                    action: (.mapFarAction, zoomIn))
            } else if model.poles.stops.isEmpty, let error = model.stopsError {
                NoteView(
                    icon: error == .offline ? .wifiSlash : .warningFill,
                    text: Text(.mapStopsFailed), glass: .sheet, action: (.actionRetry, retryStops))
            } else {
                vehicles
            }
        }
    }

    @ViewBuilder private var vehicles: some View {
        switch model.news {
        case .unknown, .live: EmptyView()
        case .none: label(.wifiSlash, .mapQuiet)
        case .failed(.offline): label(.wifiSlash, .mapOffline)
        case .failed: label(.warningFill, .mapStuck)
        }
    }

    /// Small: it may stay there all day.
    private func label(_ icon: Icon, _ text: LocalizedStringResource) -> some View {
        HStack(spacing: Space.s) {
            IconView(icon, size: 18, growsLike: .subheadline)
            Text(text).textStyle(.smallSemiBold)
        }
        .foregroundStyle(.textInk)
        .padding(.horizontal, Space.l)
        .padding(.vertical, Space.s)
        .glass(.sheet, in: .rect(cornerRadius: 20))
        .accessibilityElement(children: .combine)
    }

    private func otherCity(at place: Coordinate) -> City? {
        guard !city.contains(place) else { return nil }
        return cities.all.first { $0.id != city.id && $0.contains(place) }
    }
}
