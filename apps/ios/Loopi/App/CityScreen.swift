import LoopiDesign
import SwiftUI

/// The frame of a page about a line or a stop: it scrolls under the back button,
/// over the whole screen without the menu.
struct CityScreen<Content: View, Footer: View>: View {
    /// What the page is called, for VoiceOver and the way back.
    let name: Text
    @ViewBuilder let content: Content
    /// The page's main button.
    @ViewBuilder let footer: Footer

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Space.l) { content }
                .padding(.horizontal, Space.l)
                .padding(.top, Space.s)
                .padding(.bottom, Space.xl)
        }
        .safeAreaInset(edge: .bottom, spacing: 0) {
            // Without the stack, a page without a button would keep the whole
            // screen free for it and scroll far past its end.
            VStack(spacing: 0) {
                footer
                    .padding(.horizontal, Space.l)
                    .padding(.vertical, Space.s)
            }
        }
        .background { AuraBackground() }
        .navigationTitle(name)
        .toolbar(removing: .title)
        .toolbarTitleDisplayMode(.inline)
        .toolbarVisibility(.hidden, for: .tabBar)
    }
}
