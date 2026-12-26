import LoopiAPI
import LoopiDesign
import LoopiStore
import SwiftUI

@main
struct LoopiApp: App {
    @State private var preferences = Preferences()
    @State private var cities = CitiesModel(client: .ofTheApp)
    @State private var now = NowModel(client: .ofTheApp)
    @State private var map = MapModel(client: .ofTheApp)
    @State private var alerts = AlertsModel(client: .ofTheApp)
    @State private var location = RiderLocation()

    var body: some Scene {
        WindowGroup {
            firstScreen
                .environment(preferences)
                .environment(cities)
                .environment(now)
                .environment(map)
                .environment(alerts)
                .environment(location)
                .foregroundStyle(.textInk)
                // Twice the usual size. The layouts are made for text up to there.
                .dynamicTypeSize(...DynamicTypeSize.accessibility2)
        }
    }

    @ViewBuilder private var firstScreen: some View {
        #if DEBUG
            if DesignGallery.isWanted {
                DesignGallery()
            } else {
                RootView()
                    .grayscale(DesignGallery.isGreyscale ? 1 : 0)
            }
        #else
            RootView()
        #endif
    }
}
