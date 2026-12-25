import LoopiAPI
import LoopiDesign
import SwiftUI

@main
struct LoopiApp: App {
    @State private var cities = CitiesModel(client: LoopiClient(address: AppSettings.apiAddress))

    var body: some Scene {
        WindowGroup {
            firstScreen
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
                CitiesView(model: cities)
            }
        #else
            CitiesView(model: cities)
        #endif
    }
}
