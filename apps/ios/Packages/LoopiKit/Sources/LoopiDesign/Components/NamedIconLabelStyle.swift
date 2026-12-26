import SwiftUI

/// Shows only the icon and gives VoiceOver the title. With the system's
/// `.iconOnly` a button with an `IconView` has no name.
public struct NamedIconLabelStyle: LabelStyle {
    public func makeBody(configuration: Configuration) -> some View {
        configuration.icon
            .accessibilityElement()
            .accessibilityLabel { _ in configuration.title }
    }
}

extension LabelStyle where Self == NamedIconLabelStyle {
    public static var namedIcon: NamedIconLabelStyle { NamedIconLabelStyle() }
}
