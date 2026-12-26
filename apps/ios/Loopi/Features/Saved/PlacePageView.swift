import LoopiCore
import SwiftUI

struct PlacePageView: View {
    let page: PlacePage

    @Environment(Navigator.self) private var navigator

    var body: some View {
        switch page.step {
        case .search(let kind): PlaceSearchView(kind: kind, city: page.city)
        case .pick(let kind):
            PickOnMapView(city: page.city, action: .pickThis) { place in
                navigator[navigator.tab].append(
                    PlacePage(step: .add(place, as: kind), city: page.city))
            }
        case .add(let place, let kind): PlaceForm(place: place, kind: kind, city: page.city)
        case .change(let place): PlaceForm(changing: place, city: page.city)
        }
    }
}
