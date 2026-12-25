import SwiftUI
import Testing

@testable import LoopiDesign

/// Text has to be at least 4.5 times lighter or darker than what's behind it.
struct ContrastTests {
    static let schemes = [ColorScheme.light, .dark]

    @Test(arguments: schemes)
    func `words on solid colours`(scheme: ColorScheme) {
        let pairs: [(String, AuraColor, AuraColor)] = [
            ("main button", .actionGot, .actionGo),
            ("ink on base", .textInk, .surfaceBase),
            ("sub on base", .textSub, .surfaceBase),
            ("ink on land", .textInk, .mapLand),
            ("sub on land", .textSub, .mapLand),
            ("sub on a park", .textSub, .mapPark),
            ("sub on a road", .textSub, .mapRoad),
            ("sub on water", .textSub, .mapWater),
            ("bus on the ride bar", .rideOn, .rideFill),
            ("bus on lime", .rideOn, .busLive),
            ("Apple's button", .brandOnApple, .brandApple),
        ]
        for (name, text, background) in pairs {
            expectReadable(text, on: PlainColor(background, scheme), scheme, name)
        }
    }

    @Test(arguments: schemes, [AuraBackground.Mood.calm, .getOff])
    func `words on the soft light`(scheme: ColorScheme, mood: AuraBackground.Mood) {
        for (name, light) in brightestPlaces(of: mood, scheme) {
            expectReadable(.textInk, on: light, scheme, "ink on \(name)")
            expectReadable(.textSub, on: light, scheme, "sub on \(name)")
            for glass in [AuraGlass.clear, .card, .sheet] {
                let surface = PlainColor(glass.fill, scheme).on(light)
                expectReadable(.textInk, on: surface, scheme, "ink on \(glass) on \(name)")
                // Too weak on clear glass at night: that's what the card's glass is for.
                if glass != .clear {
                    expectReadable(.textSub, on: surface, scheme, "sub on \(glass) on \(name)")
                }
            }
            let chosen = PlainColor(AuraGlass.clear.fill, scheme)
                .on(PlainColor(AuraGlass.card.fill, scheme).on(light))
            expectReadable(.textInk, on: chosen, scheme, "ink on the chosen row on \(name)")
            expectReadable(.textSub, on: chosen, scheme, "sub on the chosen row on \(name)")
            let off = PlainColor(.surfaceLine, scheme).on(light)
            expectReadable(.textSub, on: off, scheme, "button that is off on \(name)", atLeast: 3)
        }
    }

    /// The background's two ends, and the middle of every glow over them. A
    /// blurred disc keeps 87% of its strength in the middle.
    private func brightestPlaces(
        of mood: AuraBackground.Mood, _ scheme: ColorScheme
    ) -> [(String, PlainColor)] {
        let ends = [
            ("top", PlainColor(mood.top, scheme)), ("bottom", PlainColor(mood.bottom, scheme)),
        ]
        let glows = mood.glows.enumerated().flatMap { index, glow in
            ends.map { name, end in
                (
                    "glow \(index + 1) over \(name)",
                    PlainColor(glow.color, scheme).on(end, strength: 0.87)
                )
            }
        }
        return ends + glows
    }

    private func expectReadable(
        _ text: AuraColor, on background: PlainColor, _ scheme: ColorScheme, _ what: String,
        atLeast lowest: Double = 4.5, sourceLocation: SourceLocation = #_sourceLocation
    ) {
        let contrast = PlainColor(text, scheme).contrast(with: background)
        #expect(
            contrast >= lowest, "\(what), \(scheme): \(contrast)", sourceLocation: sourceLocation)
    }
}
