import SwiftUI

/// Loopi's bus in three rings of glass: the picture of a welcome.
public struct BusOrb: View {
    private let diameter: CGFloat
    private let isHappy: Bool

    /// - Parameters:
    ///   - diameter: Of the outer ring.
    ///   - isHappy: On a trip, when the rider is there or almost.
    public init(diameter: CGFloat, isHappy: Bool = false) {
        self.diameter = diameter
        self.isHappy = isHappy
    }

    public var body: some View {
        ZStack {
            ForEach([1, 0.79, 0.58], id: \.self) { share in
                Circle()
                    .fill(.surfaceGlass)
                    .strokeBorder(.surfaceEdge, lineWidth: 1)
                    .frame(width: diameter * share, height: diameter * share)
            }
            BusFace(body: .textInk, face: .surfaceBase, mood: isHappy ? .happy : .awake)
                .frame(width: diameter * 0.34)
        }
        .accessibilityHidden(true)
    }
}
