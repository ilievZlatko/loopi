import LoopiCore
import LoopiDesign
import SwiftUI

/// The four tabs. The system draws the menu and stands it where it belongs:
/// below, or in the column under the camera on iPhone Duo.
struct MainTabs: View {
    let city: City

    @State private var navigator = Navigator()
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        TabView(selection: $navigator.tab) {
            ForEach(AppTab.allCases, id: \.self) { tab in
                Tab(value: tab) {
                    TabScreen(tab: tab, city: city, path: $navigator[tab]) {
                        content(of: tab)
                    }
                } label: {
                    Label {
                        Text(tab.title)
                    } icon: {
                        Image(icon: tab.icon(isSelected: tab == navigator.tab))
                    }
                }
            }
        }
        // Not on the bar that opens it: a screen that reloads replaces that, and
        // would close the planner with it.
        .fullScreenCover(isPresented: $navigator.isPlanning) {
            PlanView(city: city) {
                navigator[navigator.tab].append(RoutesPage(trip: $0, city: city))
            }
        }
        .environment(navigator)
        .keepingSavedItems(of: city)
        .keepingAccount()
        .tint(AuraColor.textInk.color(in: scheme))
    }

    @ViewBuilder private func content(of tab: AppTab) -> some View {
        switch tab {
        case .now: NowView(city: city)
        case .saved: SavedView(city: city)
        case .map: MapView(city: city)
        case .lines: LinesView(city: city)
        }
    }
}
