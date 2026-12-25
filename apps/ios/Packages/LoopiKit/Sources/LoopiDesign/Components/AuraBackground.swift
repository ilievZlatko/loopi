import SwiftUI

/// The soft coloured light behind a screen. Screens with a map have none.
public struct AuraBackground: View {
    public enum Mood: Sendable {
        case calm
        /// The warm light of "Get off next" and the splash screen.
        case getOff
    }

    private let mood: Mood

    @Environment(\.colorScheme) private var scheme

    public init(_ mood: Mood = .calm) {
        self.mood = mood
    }

    public var body: some View {
        // Drawn once as a picture: a blur this large is too much for every frame.
        Canvas { context, size in
            let area = CGRect(origin: .zero, size: size)
            context.fill(
                Path(area),
                with: .linearGradient(
                    Gradient(colors: [mood.top.color(in: scheme), mood.bottom.color(in: scheme)]),
                    startPoint: .zero, endPoint: CGPoint(x: 0, y: size.height)))
            context.addFilter(.blur(radius: Blur.glow / 2))
            for glow in mood.glows {
                context.fill(
                    Path(ellipseIn: glow.frame(in: size)),
                    with: .color(glow.color.color(in: scheme)))
            }
        }
        .ignoresSafeArea()
        .accessibilityHidden(true)
    }
}
