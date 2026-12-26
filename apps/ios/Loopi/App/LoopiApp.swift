import LoopiAPI
import LoopiDesign
import LoopiStore
import SwiftUI

@main
struct LoopiApp: App {
    @State private var preferences = Preferences()
    @State private var saved: SavedStore
    @State private var recent = RecentStore()
    @State private var account: AccountModel
    @State private var cities = CitiesModel(client: .ofTheApp)
    @State private var now = NowModel(client: .ofTheApp)
    @State private var map = MapModel(client: .ofTheApp, copies: .ofTheApp)
    @State private var lines = LinesModel(client: .ofTheApp, copies: .ofTheApp)
    @State private var alerts = AlertsModel(client: .ofTheApp)
    @State private var location = RiderLocation()

    init() {
        let saved = SavedStore()
        _saved = State(initialValue: saved)
        _account = State(initialValue: AccountModel(keeping: saved))
    }

    var body: some Scene {
        WindowGroup {
            firstScreen
                .environment(preferences)
                .environment(saved)
                .environment(recent)
                .environment(account)
                .environment(cities)
                .environment(now)
                .environment(map)
                .environment(lines)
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
