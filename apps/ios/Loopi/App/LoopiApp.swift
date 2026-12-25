import LoopiAPI
import SwiftUI

@main
struct LoopiApp: App {
    @State private var cities = CitiesModel(client: LoopiClient(address: AppSettings.apiAddress))

    var body: some Scene {
        WindowGroup {
            CitiesView(model: cities)
        }
    }
}
