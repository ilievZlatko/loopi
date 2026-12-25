import LoopiDesign
import LoopiStore
import SwiftUI

/// The first start asks for the city; after that the app opens on its tabs.
struct RootView: View {
    @Environment(Preferences.self) private var preferences
    @Environment(CitiesModel.self) private var cities

    var body: some View {
        Group {
            if let city = preferences.city {
                MainTabs(city: city)
                    .task { await cities.load() }
            } else {
                FirstCityView()
            }
        }
        .onChange(of: cities.phase) { preferences.refreshCity(from: cities.all) }
        .preferredColorScheme(preferences.theme.colorScheme)
    }
}
