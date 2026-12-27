import AppIntents
import LoopiCore
import LoopiDesign
import SwiftUI

/// Opened, right of the camera: the minutes, or the button to get off.
struct IslandTrailing: View {
    let look: TripLook

    var body: some View {
        switch look.trip.kind {
        case .getOffNext:
            Button(intent: GotItIntent()) {
                Text(.tripGotIt)
                    .textStyle(.smallBold)
                    .foregroundStyle(.rideOn)
                    .padding(.horizontal, Space.l)
                    .frame(minHeight: Size.tap)
                    .background(.rideFill, in: .capsule)
            }
            .buttonStyle(.plain)
        case .arrived:
            EmptyView()
        default:
            TripMinutes(look: look)
                .textStyle(.titlePlace)
                .lineLimit(1)
                .frame(minHeight: 36)
        }
    }
}
