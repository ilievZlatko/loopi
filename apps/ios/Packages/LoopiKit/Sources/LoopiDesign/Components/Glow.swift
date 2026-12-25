import SwiftUI

/// One blurred disc of the background, placed as on the 402 × 874 design.
struct Glow {
    let color: AuraColor
    let x: CGFloat
    let y: CGFloat
    let diameter: CGFloat

    /// Its centre keeps its place on every screen; its size follows the shorter side.
    func frame(in size: CGSize) -> CGRect {
        let diameter = diameter * max(1, min(size.width, size.height) / 402)
        let radius = self.diameter / 2
        return CGRect(
            x: (x + radius) / 402 * size.width - diameter / 2,
            y: (y + radius) / 874 * size.height - diameter / 2,
            width: diameter, height: diameter)
    }
}

extension AuraBackground.Mood {
    var top: AuraColor { self == .calm ? .backgroundTop : .alertTop }
    var bottom: AuraColor { self == .calm ? .backgroundBottom : .alertBottom }

    var glows: [Glow] {
        switch self {
        case .calm:
            [
                Glow(color: .glow1, x: -60, y: 430, diameter: 340),
                Glow(color: .glow2, x: 180, y: 90, diameter: 330),
                Glow(color: .glow3, x: -120, y: 120, diameter: 300),
                Glow(color: .glow4, x: 210, y: 600, diameter: 300),
            ]
        case .getOff:
            [
                Glow(color: .alertGlow1, x: 10, y: 330, diameter: 400),
                Glow(color: .alertGlow2, x: -80, y: 60, diameter: 320),
                Glow(color: .alertGlow3, x: 200, y: 560, diameter: 330),
                Glow(color: .alertGlow4, x: 190, y: 40, diameter: 280),
            ]
        }
    }
}
