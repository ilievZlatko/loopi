import LoopiCore
import SwiftUI

struct PlacePageView: View {
    let page: PlacePage

    var body: some View {
        switch page.step {
        case .search(let kind): PlaceSearchView(kind: kind, city: page.city)
        case .add(let place, let kind): PlaceForm(place: place, kind: kind, city: page.city)
        case .change(let place): PlaceForm(changing: place, city: page.city)
        }
    }
}
