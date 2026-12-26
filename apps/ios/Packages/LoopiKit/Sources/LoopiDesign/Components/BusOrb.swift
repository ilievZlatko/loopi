import SwiftUI

/// Loopi's bus in three rings of glass: the picture of a welcome.
public struct BusOrb: View {
    private let diameter: CGFloat

    /// - Parameter diameter: Of the outer ring.
    public init(diameter: CGFloat) {
        self.diameter = diameter
    }

    public var body: some View {
        ZStack {
            ForEach([1, 0.79, 0.58], id: \.self) { share in
                Circle()
                    .fill(.surfaceGlass)
                    .strokeBorder(.surfaceEdge, lineWidth: 1)
                    .frame(width: diameter * share, height: diameter * share)
            }
            BusFace(body: .textInk, face: .surfaceBase)
                .frame(width: diameter * 0.34)
        }
        .accessibilityHidden(true)
    }
}
