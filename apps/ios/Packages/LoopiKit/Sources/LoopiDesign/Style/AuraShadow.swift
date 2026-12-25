import CoreGraphics

struct AuraShadow {
    let y: CGFloat
    /// As in Figma. SwiftUI's radius is half of it.
    let blur: CGFloat
    let color: AuraColor
}
