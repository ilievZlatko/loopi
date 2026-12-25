import SwiftUI

/// Every other button with words: glass. On a map, `.quiet(on: .sheet)`.
public struct QuietButtonStyle: ButtonStyle {
    let glass: AuraGlass

    public func makeBody(configuration: Configuration) -> some View {
        PillLabel(configuration: configuration, ink: .textInk) {
            Color.clear.glass(glass, in: .capsule)
        }
    }
}

extension ButtonStyle where Self == QuietButtonStyle {
    public static var quiet: QuietButtonStyle { QuietButtonStyle(glass: .clear) }
    public static func quiet(on glass: AuraGlass) -> QuietButtonStyle {
        QuietButtonStyle(glass: glass)
    }
}
