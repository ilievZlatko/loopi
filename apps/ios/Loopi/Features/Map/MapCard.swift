import LoopiDesign
import SwiftUI

/// What stands above the menu about the marker the rider chose.
struct MapCard<Title: View, Content: View, Footer: View>: View {
    let close: () -> Void
    @ViewBuilder let title: Title
    @ViewBuilder let content: Content
    /// Always there, also when the content scrolls.
    @ViewBuilder let footer: Footer

    @Environment(\.mapCardHeight) private var highest

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .top, spacing: Space.s) {
                title
                    .frame(maxWidth: .infinity, minHeight: Size.tap, alignment: .leading)
                Button(action: close) {
                    IconView(.x, size: 20)
                        .frame(minWidth: Size.tap, minHeight: Size.tap)
                        .contentShape(.rect)
                }
                .buttonStyle(.plain)
                .accessibilityLabel(Text(.actionClose))
            }
            NoHigher(limit: highest) { content }
                .padding(.trailing, Space.s)
            footer
                .padding(.top, Space.m)
                .padding(.trailing, Space.s)
        }
        .foregroundStyle(.textInk)
        .padding(.leading, Space.l)
        .padding(.trailing, Space.s)
        .padding(.top, Space.s)
        .padding(.bottom, Space.l)
        .glassCard(.sheet)
        .frame(maxWidth: 480)
        .accessibilityElement(children: .contain)
        .accessibilityAction(.escape, close)
    }
}
