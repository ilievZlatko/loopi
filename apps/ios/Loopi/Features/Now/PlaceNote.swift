import LoopiCore
import LoopiDesign
import LoopiStore
import SwiftUI

/// Why these stops aren't the ones around the rider, if they aren't.
struct PlaceNote: View {
    let place: NowModel.Place
    let city: City

    @Environment(RiderLocation.self) private var location
    @Environment(CitiesModel.self) private var cities
    @Environment(Preferences.self) private var preferences
    @Environment(\.openURL) private var openURL

    var body: some View {
        switch place {
        case .nearRider:
            EmptyView()
        case .center:
            withoutPosition
        case .centerFromOutside:
            outside
        case .centerFromOtherCity(let id):
            if let other = cities.all.first(where: { $0.id == id }) {
                NoteView(
                    icon: .compassFill, text: Text(.nowPlaceOther(other.name(in: .ofTheApp))),
                    action: (.nowPlaceOtherAction, { preferences.choose(other) }))
            } else {
                // The list of cities hasn't come yet, so we can't name it.
                outside
            }
        }
    }

    private var outside: some View {
        NoteView(icon: .compassFill, text: Text(.nowPlaceOutside(city.name(in: .ofTheApp))))
    }

    @ViewBuilder private var withoutPosition: some View {
        switch location.access {
        case .notAsked:
            NoteView(
                icon: .navigationArrowFill, text: Text(.nowPlaceAsk),
                action: (
                    .nowPlaceAskAction,
                    {
                        // Not the note's own task: it is gone once the rider has answered.
                        Task { await location.ask() }
                    }
                ))
        case .denied:
            NoteView(
                icon: .navigationArrowFill, text: Text(.nowPlaceDenied),
                action: (
                    .nowPlaceDeniedAction,
                    {
                        if let settings = URL(string: UIApplication.openSettingsURLString) {
                            openURL(settings)
                        }
                    }
                ))
        case .allowed:
            NoteView(icon: .navigationArrowFill, text: Text(.nowPlaceUnknown))
        }
    }
}
