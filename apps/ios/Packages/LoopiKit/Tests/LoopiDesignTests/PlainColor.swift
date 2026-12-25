import Foundation
import SwiftUI

@testable import LoopiDesign

/// A colour as numbers, to work out what the eye gets.
struct PlainColor {
    var red: Double
    var green: Double
    var blue: Double
    var alpha: Double

    init(_ color: AuraColor, _ scheme: ColorScheme) {
        let value = scheme == .dark ? color.dark : color.light
        red = Double(value >> 24 & 0xFF) / 255
        green = Double(value >> 16 & 0xFF) / 255
        blue = Double(value >> 8 & 0xFF) / 255
        alpha = Double(value & 0xFF) / 255
    }

    func on(_ below: PlainColor, strength: Double = 1) -> PlainColor {
        let share = alpha * strength
        var result = below
        result.red = red * share + below.red * (1 - share)
        result.green = green * share + below.green * (1 - share)
        result.blue = blue * share + below.blue * (1 - share)
        return result
    }

    private var luminance: Double {
        func linear(_ part: Double) -> Double {
            part <= 0.04045 ? part / 12.92 : pow((part + 0.055) / 1.055, 2.4)
        }
        return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue)
    }

    /// WCAG's contrast between two colours that let nothing through.
    func contrast(with other: PlainColor) -> Double {
        let lights = [luminance, other.luminance].sorted()
        return (lights[1] + 0.05) / (lights[0] + 0.05)
    }
}
