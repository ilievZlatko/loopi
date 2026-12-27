import LoopiCore
import LoopiDesign
import SwiftUI

/// What every tab has: its title, and the profile circle that opens Settings.
/// On two of them the bell stands beside it.
struct TabScreen<Content: View>: View {
    let tab: AppTab
    let city: City
    @Binding var path: NavigationPath
    @ViewBuilder let content: Content

    @Environment(AccountModel.self) private var account
    @Environment(\.displayScale) private var displayScale
    @Environment(\.legibilityWeight) private var legibilityWeight

    var body: some View {
        NavigationStack(path: $path) {
            content
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .withTripDock()
                .background {
                    // No glows behind a map.
                    if tab == .map {
                        Rectangle().fill(.mapLand).ignoresSafeArea()
                    } else {
                        AuraBackground()
                    }
                }
                .navigationTitle(Text(tab.title))
                .toolbar(removing: .title)
                .toolbarTitleDisplayMode(.inline)
                .toolbar {
                    if tab.hasTitle { titleItem }
                    if tab.hasBell { bellItem }
                    ToolbarItem(placement: .topBarTrailing) {
                        Button {
                            path = NavigationPath([SettingsPage.settings])
                        } label: {
                            profileLabel
                        }
                    }
                }
                .navigationDestination(for: SettingsPage.self) { SettingsPageView(page: $0) }
                .navigationDestination(for: LinePage.self) { LineView(page: $0) }
                .navigationDestination(for: TimetablePage.self) { TimetableView(page: $0) }
                .navigationDestination(for: PlacePage.self) { PlacePageView(page: $0) }
                .navigationDestination(for: RoutesPage.self) { RoutesView(page: $0) }
                .navigationDestination(for: JourneyPage.self) { JourneyView(page: $0) }
                .navigationDestination(for: JourneyMapPage.self) { JourneyMapView(page: $0) }
                .navigationDestination(for: AlertsPage.self) { AlertsView(page: $0) }
                .navigationDestination(for: AlertPage.self) { AlertView(page: $0) }
        }
    }

    private var profileLabel: some View {
        Label {
            Text(.settingsTitle)
        } icon: {
            profileImage
        }
    }

    private var profileImage: Image {
        account.rider?.initial
            .flatMap { Image(letter: $0, scale: displayScale, weight: legibilityWeight) }
            ?? Image(icon: .user)
    }

    @ToolbarContentBuilder private var bellItem: some ToolbarContent {
        ToolbarItem(placement: .topBarTrailing) {
            Button {
                path = NavigationPath([AlertsPage(city: city)])
            } label: {
                Label {
                    Text(.alertsTitle)
                } icon: {
                    Image(icon: .bell)
                }
            }
        }
        if #available(iOS 26, *) {
            // Two circles, not one long pill.
            ToolbarSpacer(.fixed, placement: .topBarTrailing)
        }
    }

    @ToolbarContentBuilder private var titleItem: some ToolbarContent {
        let title = ToolbarItem(placement: .topBarLeading) { TabTitle(tab: tab) }
        if #available(iOS 26, *) {
            title.sharedBackgroundVisibility(.hidden)
        } else {
            title
        }
    }
}
