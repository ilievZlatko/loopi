import LoopiCore
import LoopiDesign
import SwiftUI

/// The minutes left of the step, or the time it ends when nobody updates it.
struct TripMinutes: View {
    let look: TripLook

    var body: some View {
        if look.trip.kind == .arrived {
            IconView(.flagCheckeredFill, size: 22)
        } else if look.isStale {
            Text(verbatim: look.trip.clock(look.trip.until))
        } else {
            MinutesText(minutesLeft: Double(look.trip.minutes))
        }
    }
}
