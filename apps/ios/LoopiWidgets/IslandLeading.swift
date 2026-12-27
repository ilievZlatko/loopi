import LoopiCore
import LoopiDesign
import SwiftUI
import WidgetKit

/// Opened, left of the camera: the step.
struct IslandLeading: View {
    let look: TripLook

    var body: some View {
        switch look.trip.kind {
        case .getOffNext, .arrived:
            HappyBus(diameter: 52)
        default:
            HStack(spacing: Space.s) {
                if let line = look.trip.line { LineNumber(line) }
                Text(look.trip.title)
                    .textStyle(.rowBold)
                    .lineLimit(1)
                    .minimumScaleFactor(0.8)
            }
            .frame(minHeight: 36)
            // Beside the camera is little room for the name of a stop.
            .dynamicIsland(verticalPlacement: .belowIfTooWide)
        }
    }
}
