import CoreText
import Testing

@testable import LoopiDesign

struct FontTests {
    @Test(arguments: [(AuraFont.manrope, [300, 400, 500, 600, 700, 800]), (.nunito, [900])])
    func `every weight is found by its name`(font: AuraFont, weights: [Int]) {
        AuraFont.register
        for weight in weights {
            let name = font.name(weight: weight)
            // An unknown name quietly gives another font.
            let found = CTFontCopyPostScriptName(CTFontCreateWithName(name as CFString, 17, nil))
            #expect(found as String == name)
        }
    }

    @Test func `the fonts have the letters of all our languages`() {
        AuraFont.register
        let font = CTFontCreateWithName("Manrope-Regular" as CFString, 17, nil)
        let letters = Array("абвгдежзийклмнопрстуфхцчшщъьюяЪЬґєіїҐЄІЇäöüßÄÖÜ№→·€".utf16)
        var glyphs = [CGGlyph](repeating: 0, count: letters.count)
        #expect(CTFontGetGlyphsForCharacters(font, letters, &glyphs, letters.count))
    }

    @Test func `Bold Text makes a style one weight heavier, up to the heaviest`() {
        #expect(AuraText.minutesLarge.weight(bolder: true) == 400)
        #expect(AuraText.lineNumber.weight(bolder: true) == 800)
        #expect(AuraText.rowBold.weight(bolder: false) == 700)
    }
}
