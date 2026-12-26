import LoopiDesign
import SwiftUI

/// A screen that has nothing to show yet: what it is about, why, and what the
/// rider can do about it.
struct EmptyScreen<Actions: View>: View {
    let icon: Icon
    let title: Text
    let text: LocalizedStringResource
    @ViewBuilder let actions: Actions

    var body: some View {
        ScrollView {
            VStack(spacing: Space.xxl) {
                Orb(icon)
                VStack(spacing: Space.s) {
                    title
                        .textStyle(.titlePlace)
                        .accessibilityAddTraits(.isHeader)
                    Text(text)
                        .textStyle(.bodyText)
                        .foregroundStyle(.textSub)
                }
                .multilineTextAlignment(.center)
                VStack(spacing: Space.m) { actions }
                    .frame(maxWidth: 480)
            }
            .padding(Space.xxl)
            .frame(maxWidth: .infinity)
        }
        .defaultScrollAnchor(.center, for: .alignment)
        .scrollBounceBehavior(.basedOnSize)
    }
}

extension EmptyScreen<EmptyView> {
    init(icon: Icon, title: Text, text: LocalizedStringResource) {
        self.init(icon: icon, title: title, text: text) {}
    }
}
