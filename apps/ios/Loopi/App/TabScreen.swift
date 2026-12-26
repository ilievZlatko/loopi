import LoopiDesign
import SwiftUI

/// What every tab has: its title, and the profile circle that opens Settings.
struct TabScreen<Content: View>: View {
    let tab: AppTab
    @Binding var path: NavigationPath
    @ViewBuilder let content: Content

    var body: some View {
        NavigationStack(path: $path) {
            content
                .frame(maxWidth: .infinity, maxHeight: .infinity)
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
                    ToolbarItem(placement: .topBarTrailing) {
                        Button {
                            path = NavigationPath([SettingsPage.settings])
                        } label: {
                            Label {
                                Text(.settingsTitle)
                            } icon: {
                                Image(icon: .user)
                            }
                        }
                    }
                }
                .navigationDestination(for: SettingsPage.self) { SettingsPageView(page: $0) }
                .navigationDestination(for: LinePage.self) { LineView(page: $0) }
                .navigationDestination(for: TimetablePage.self) { TimetableView(page: $0) }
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
