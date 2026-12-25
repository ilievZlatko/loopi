import CoreText
import Foundation
import SwiftUI

enum AuraFont: String {
    case manrope = "Manrope"
    /// Only for the "loopi" wordmark.
    case nunito = "Nunito"

    /// The font's own name for one of its weights.
    func name(weight: Int) -> String {
        let names = [
            300: "Light", 400: "Regular", 500: "Medium", 600: "SemiBold", 700: "Bold",
            800: "ExtraBold", 900: "Black",
        ]
        guard let name = names[weight] else { preconditionFailure("No weight \(weight)") }
        return "\(rawValue)-\(name)"
    }

    func font(weight: Int, size: CGFloat) -> Font {
        Self.register
        return .custom(name(weight: weight), fixedSize: size)
    }

    /// Fonts in a package aren't in an app's Info.plist, so the system hears
    /// about them the first time one is used: in the app, a widget or a preview.
    static let register: Void = {
        for name in ["Manrope", "Nunito"] {
            guard let file = Bundle.module.url(forResource: name, withExtension: "ttf") else {
                preconditionFailure("\(name).ttf is missing from LoopiDesign")
            }
            CTFontManagerRegisterFontsForURL(file as CFURL, .process, nil)
        }
    }()
}
