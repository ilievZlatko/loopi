import LoopiCore
import LoopiDesign
import SwiftUI

/// The four tabs. The system draws the menu and stands it where it belongs:
/// below, or in the column under the camera on iPhone Duo.
struct MainTabs: View {
    let city: City

    @State private var selected = AppTab.now
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        TabView(selection: $selected) {
            ForEach(AppTab.allCases, id: \.self) { tab in
                Tab(value: tab) {
                    TabScreen(tab: tab) { content(of: tab) }
                } label: {
                    Label {
                        Text(tab.title)
                    } icon: {
                        Image(icon: tab.icon(isSelected: tab == selected))
                    }
                }
            }
        }
        .tint(AuraColor.textInk.color(in: scheme))
    }

    @ViewBuilder private func content(of tab: AppTab) -> some View {
        switch tab {
        case .now: NowView(city: city)
        case .saved: SavedView()
        case .map: MapView(city: city)
        case .lines: UnfinishedView(tab: tab, city: city)
        }
    }
}
