import LoopiCore
import LoopiDesign
import SwiftUI

/// When another app's activity has the island too: only the minutes.
struct TripMinimal: View {
    let look: TripLook

    var body: some View {
        switch look.trip.kind {
        case .getOffNext, .arrived:
            HappyBus(diameter: 24)
        default:
            Text(verbatim: look.isStale ? "–" : "\(look.trip.minutes)")
                .textStyle(.smallBold)
                .accessibilityLabel(Text(.timeMinutes(look.trip.minutes)))
        }
    }
}
