import LoopiCore
import LoopiDesign
import SwiftUI

/// The cities Loopi works in. Shows that the app and the API understand each
/// other; the tabs take its place, and it becomes the city choice in Settings.
struct CitiesView: View {
    let model: CitiesModel

    @State private var attempt = 0

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Space.xl) {
                Text(.citiesTitle)
                    .textStyle(.titleLarge)
                    .accessibilityAddTraits(.isHeader)
                    .padding(.horizontal, Space.s)
                content
            }
            .padding(.horizontal, Space.l)
            .padding(.vertical, Space.xl)
        }
        .refreshable { await model.load() }
        .background { AuraBackground() }
        .task(id: attempt) { await model.load() }
    }

    @ViewBuilder private var content: some View {
        switch model.phase {
        case .loading:
            ProgressView()
                .frame(maxWidth: .infinity, minHeight: 200)
        case .loaded(let cities):
            CityList(cities: cities)
        case .failed(let error):
            LoadFailedView(error: error) { attempt += 1 }
        }
    }
}
