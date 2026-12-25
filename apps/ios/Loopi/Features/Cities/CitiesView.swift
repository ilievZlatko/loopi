import LoopiCore
import SwiftUI

/// The cities Loopi works in. Shows that the app and the API understand each
/// other; the tabs take its place, and it becomes the city choice in Settings.
struct CitiesView: View {
    let model: CitiesModel

    @State private var attempt = 0

    var body: some View {
        NavigationStack {
            content
                .navigationTitle(.citiesTitle)
        }
        .task(id: attempt) { await model.load() }
    }

    @ViewBuilder private var content: some View {
        switch model.phase {
        case .loading:
            ProgressView()
        case .loaded(let cities):
            List(cities) { CityRow(city: $0) }
                .refreshable { await model.load() }
        case .failed(let error):
            LoadFailedView(error: error) { attempt += 1 }
        }
    }
}
