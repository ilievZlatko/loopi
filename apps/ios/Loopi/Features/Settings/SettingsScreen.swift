import LoopiDesign
import SwiftUI

/// The frame of every page of Settings: the title under the back button, and
/// the whole screen without the menu.
struct SettingsScreen<Content: View>: View {
    let title: Text
    @ViewBuilder let content: Content

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Space.l) {
                ScreenTitle(title)
                    .padding(.bottom, Space.s)
                content
            }
            .padding(.horizontal, Space.l)
            .padding(.top, Space.m)
            .padding(.bottom, Space.xl)
        }
        .background { AuraBackground() }
        .navigationTitle(title)
        .toolbar(removing: .title)
        .toolbarTitleDisplayMode(.inline)
        .toolbarVisibility(.hidden, for: .tabBar)
    }
}
