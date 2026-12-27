import LoopiCore
import SwiftUI

/// Opened, under the camera: the ride and what comes next.
struct IslandBottom: View {
    let look: TripLook

    var body: some View {
        switch look.trip.kind {
        case .getOffNext, .arrived: BigStep(trip: look.trip)
        default: TripDetails(look: look)
        }
    }
}
