import LoopiCore
import LoopiDesign
import SwiftUI

/// Beside the camera: which line.
struct CompactLeading: View {
    let look: TripLook

    var body: some View {
        HStack(spacing: Space.xs) {
            switch look.trip.kind {
            case .getOffNext, .arrived:
                HappyBus(diameter: 24)
            default:
                if let line = look.trip.line {
                    VehicleBall(look.trip.mode, isLive: look.isLive, diameter: 24)
                    Text(verbatim: line)
                        .textStyle(.smallBold)
                        .lineLimit(1)
                } else {
                    IconView(.personSimpleWalkFill, size: 22)
                }
            }
        }
    }
}
