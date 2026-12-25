import SwiftUI

/// The thin line between two rows of a card.
public struct RowLine: View {
    public init() {}

    public var body: some View {
        Rectangle()
            .fill(.surfaceLine)
            .frame(height: 1)
            .accessibilityHidden(true)
    }
}
