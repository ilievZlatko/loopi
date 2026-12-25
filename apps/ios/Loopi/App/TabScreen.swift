import LoopiDesign
import SwiftUI

/// What every tab has: its title, and the profile circle that opens Settings.
struct TabScreen<Content: View>: View {
    let tab: AppTab
    @ViewBuilder let content: Content

    @State private var path: [SettingsPage] = []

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
                    // The map says itself what it is, and its names would run into a title.
                    if tab != .map { titleItem }
                    ToolbarItem(placement: .topBarTrailing) {
                        Button {
                            path = [.settings]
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
        }
    }

    @ToolbarContentBuilder private var titleItem: some ToolbarContent {
        let title = ToolbarItem(placement: .topBarLeading) {
            Text(tab.title)
                .textStyle(.titleLarge)
                .foregroundStyle(.textInk)
                .fixedSize()
                // In line with the content below, and level with the circle.
                .padding(.leading, Space.s)
                .padding(.bottom, Space.s)
                .accessibilityAddTraits(.isHeader)
        }
        if #available(iOS 26, *) {
            title.sharedBackgroundVisibility(.hidden)
        } else {
            title
        }
    }
}
