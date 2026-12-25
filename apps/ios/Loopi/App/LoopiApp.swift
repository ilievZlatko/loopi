import LoopiAPI
import LoopiDesign
import LoopiStore
import SwiftUI

@main
struct LoopiApp: App {
    @State private var preferences = Preferences()
    @State private var cities = CitiesModel(client: LoopiClient(address: AppSettings.apiAddress))

    var body: some Scene {
        WindowGroup {
            firstScreen
                .environment(preferences)
                .environment(cities)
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
