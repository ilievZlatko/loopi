import SwiftUI

/// A big glass ball with an icon: what a screen without content is about.
public struct Orb: View {
    private let icon: Icon

    public init(_ icon: Icon) {
        self.icon = icon
    }

    public var body: some View {
        IconView(icon, size: 64, growsLike: .largeTitle)
            .padding(43)
            .glass(.clear, in: .circle)
            .accessibilityHidden(true)
    }
}
