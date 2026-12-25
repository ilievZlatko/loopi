import LoopiDesign
import SwiftUI

/// A screen that has nothing to show yet: what it is about, and why.
struct EmptyScreen: View {
    let icon: Icon
    let title: Text
    let text: LocalizedStringResource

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
            }
            .padding(Space.xxl)
            .frame(maxWidth: .infinity)
        }
        .defaultScrollAnchor(.center, for: .alignment)
        .scrollBounceBehavior(.basedOnSize)
    }
}
