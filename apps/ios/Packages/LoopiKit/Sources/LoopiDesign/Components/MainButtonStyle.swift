import SwiftUI

/// The one main button of a screen: dark, white at night, never coral or lime.
/// Large (`.controlSize(.large)`) at the foot of a screen, else medium.
public struct MainButtonStyle: ButtonStyle {
    public init() {}

    public func makeBody(configuration: Configuration) -> some View {
        PillLabel(configuration: configuration, ink: .actionGot) { Capsule().fill(.actionGo) }
    }
}

extension ButtonStyle where Self == MainButtonStyle {
    public static var main: MainButtonStyle { MainButtonStyle() }
}
