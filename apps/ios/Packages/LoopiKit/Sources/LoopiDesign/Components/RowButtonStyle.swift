import SwiftUI

/// A row of a card that can be tapped, from edge to edge.
public struct RowButtonStyle: ButtonStyle {
    public func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .frame(maxWidth: .infinity, minHeight: Size.tap, alignment: .leading)
            .contentShape(.rect)
            .pressFeedback(configuration.isPressed)
    }
}

extension ButtonStyle where Self == RowButtonStyle {
    public static var row: RowButtonStyle { RowButtonStyle() }
}
