import SwiftUI

extension Image {
    /// For the places that take only an image, such as a tab. Else `IconView`.
    public init(icon: Icon) {
        self.init(decorative: icon.rawValue, bundle: .module)
    }
}

/// An icon of the design system. It grows with the text around it and takes its
/// colour. VoiceOver skips it: a word beside it, or the button's title, says it.
public struct IconView: View {
    private let icon: Icon
    @ScaledMetric private var size: CGFloat

    public init(_ icon: Icon, size: CGFloat = 24, growsLike: Font.TextStyle = .body) {
        self.icon = icon
        _size = ScaledMetric(wrappedValue: size, relativeTo: growsLike)
    }

    public var body: some View {
        Image(icon: icon)
            .resizable()
            .scaledToFit()
            .frame(width: size, height: size)
    }
}
