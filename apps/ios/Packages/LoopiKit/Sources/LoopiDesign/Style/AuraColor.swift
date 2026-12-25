import SwiftUI

/// A colour of the design system. It picks its light or dark value by itself:
/// `.foregroundStyle(.textInk)`, `.background(.surfaceBase)`.
public struct AuraColor: ShapeStyle, Hashable {
    /// 0xRRGGBBAA
    let light: UInt32
    let dark: UInt32

    public func resolve(in environment: EnvironmentValues) -> Color {
        color(in: environment.colorScheme)
    }

    /// For the few places that take only a `Color`, such as a shadow.
    public func color(in scheme: ColorScheme) -> Color {
        let value = scheme == .dark ? dark : light
        func part(_ shift: UInt32) -> Double { Double(value >> shift & 0xFF) / 255 }
        return Color(red: part(24), green: part(16), blue: part(8), opacity: part(0))
    }

    /// `#RRGGBB`, without its transparency, for what isn't drawn by SwiftUI.
    public func hex(in scheme: ColorScheme) -> String {
        let value = String((scheme == .dark ? dark : light) >> 8, radix: 16, uppercase: true)
        return "#" + String(repeating: "0", count: 6 - value.count) + value
    }
}
