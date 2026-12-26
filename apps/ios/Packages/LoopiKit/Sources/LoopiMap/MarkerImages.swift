#if os(iOS)
    import LoopiCore
    import LoopiDesign
    import SwiftUI
    import UIKit

    /// Draws Loopi's markers as pictures: MapLibre moves pictures, not views, and
    /// that keeps hundreds of them smooth.
    @MainActor struct MarkerImages {
        let look: MarkerLook

        /// Room for the shadows, which are part of the picture.
        private static let shadow: CGFloat = 16

        var stop: UIImage? { picture(of: StopMarker(.near)) }
        var stopFar: UIImage? { picture(of: StopMarker(.far)) }
        var vehicleFar: UIImage? { picture(of: LiveVehicleDot()) }
        var rider: UIImage? { picture(of: RiderMarker()) }
        var start: UIImage? { picture(of: StartMarker()) }
        var finish: UIImage? { picture(of: FinishMarker()) }

        func vehicle(_ vehicle: Vehicle) -> UIImage? {
            // The same room below as the number takes above, so the middle of the
            // picture is the middle of the ball.
            picture(of: LiveVehicleMarker(vehicle.mode, line: vehicle.line), extra: 14)
        }

        func name(_ name: String) -> UIImage? {
            picture(of: MapName(name), width: nameWidth)
        }

        func number(_ line: String) -> UIImage? {
            picture(of: LineNumber(line, on: .bus))
        }

        /// Grows with the text, so that no word breaks in the middle.
        private var nameWidth: CGFloat {
            UIFontMetrics(forTextStyle: .subheadline).scaledValue(
                for: 130,
                compatibleWith: UITraitCollection(
                    preferredContentSizeCategory: UIContentSizeCategory(textSize)))
        }

        /// Larger, a marker would cover the streets. Its card has it in full size.
        private var textSize: DynamicTypeSize { min(look.textSize, .xxxLarge) }

        private func picture(
            of marker: some View, extra: CGFloat = 0, width: CGFloat? = nil
        ) -> UIImage? {
            let renderer = ImageRenderer(
                content:
                    marker
                    .padding(Self.shadow + extra)
                    .environment(\.colorScheme, look.scheme)
                    .environment(\.dynamicTypeSize, textSize))
            renderer.scale = look.displayScale
            renderer.proposedSize = .init(
                width: width.map { $0 + 2 * (Self.shadow + extra) }, height: nil)
            return renderer.uiImage
        }
    }
#endif
