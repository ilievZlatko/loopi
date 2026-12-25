import LoopiCore
import LoopiDesign
import SwiftUI

/// Loads the cities and shows them, or why there are none.
struct CitiesLoader<Content: View>: View {
    @ViewBuilder let content: ([City]) -> Content

    @Environment(CitiesModel.self) private var model
    @State private var attempt = 0

    var body: some View {
        Group {
            switch model.phase {
            case .loading:
                ProgressView()
                    .frame(maxWidth: .infinity, minHeight: 200)
            case .loaded(let cities):
                content(cities)
            case .failed(let error):
                LoadFailedView(error: error) { attempt += 1 }
            }
        }
        .task(id: attempt) { await model.load() }
    }
}
