import SwiftUI

/// Loopi's happy bus in a coral ball: on the Lock Screen and in the Dynamic
/// Island, when it's time to get off. Words stand beside it.
public struct HappyBus: View {
    private let diameter: CGFloat

    public init(diameter: CGFloat) {
        self.diameter = diameter
    }

    public var body: some View {
        BusFace(body: .rideOn, face: .rideFill, mood: .happy)
            .padding(diameter * 0.17)
            .frame(width: diameter, height: diameter)
            .background(.rideFill, in: .circle)
            .accessibilityHidden(true)
    }
}
