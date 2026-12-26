import SwiftUI

/// The pin that stands in the middle while the map moves under it. The bottom of
/// the view is the place.
public struct PickMarker: View {
    public init() {}

    public var body: some View {
        Image(icon: .mapPinFill)
            .resizable()
            .foregroundStyle(.textInk)
            .frame(width: 62, height: 62)
            .auraShadow(.stop)
            // The picture has a little air under its point.
            .padding(.bottom, -5)
            .accessibilityHidden(true)
    }
}
