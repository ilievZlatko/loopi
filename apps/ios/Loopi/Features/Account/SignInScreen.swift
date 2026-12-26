import LoopiDesign
import SwiftUI

/// The frame of the pages for coming in: what to fill in under the title, and
/// at the foot what else the rider can do.
struct SignInScreen<Content: View, Footer: View>: View {
    let title: Text
    var text: Text?
    @ViewBuilder let content: Content
    @ViewBuilder let footer: Footer

    @State private var height: CGFloat = 0

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Space.l) {
                VStack(alignment: .leading, spacing: Space.s) {
                    ScreenTitle(title)
                    text?
                        .textStyle(.rowMedium)
                        .foregroundStyle(.textSub)
                        .padding(.horizontal, Space.s)
                }
                .padding(.bottom, Space.s)
                content
                Spacer(minLength: 0)
                VStack(spacing: Space.l) { footer }
                    .frame(maxWidth: .infinity)
            }
            .padding(.horizontal, Space.l)
            .padding(.top, Space.s)
            .padding(.bottom, Space.m)
            // At the foot of the screen, or after everything when it's longer.
            .frame(minHeight: height, alignment: .top)
        }
        .onGeometryChange(for: CGFloat.self) {
            $0.size.height
        } action: {
            height = $0
        }
        .scrollDismissesKeyboard(.interactively)
        .scrollBounceBehavior(.basedOnSize)
        .background { AuraBackground() }
        .navigationTitle(title)
        .toolbar(removing: .title)
        .toolbarTitleDisplayMode(.inline)
        .toolbarVisibility(.hidden, for: .tabBar)
    }
}

extension SignInScreen where Footer == EmptyView {
    init(title: Text, text: Text? = nil, @ViewBuilder content: () -> Content) {
        self.init(title: title, text: text, content: content) {}
    }
}
