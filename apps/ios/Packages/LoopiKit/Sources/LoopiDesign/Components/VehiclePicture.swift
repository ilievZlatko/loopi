import LoopiCore
import SwiftUI

/// What a vehicle looks like: Loopi's bus with its face, or the icon of its kind.
struct VehiclePicture: View {
    let mode: VehicleMode
    let ink: AuraColor
    let face: AuraColor
    var isAwake = true
    /// Of the ball it stands in.
    let diameter: CGFloat

    var body: some View {
        switch mode {
        case .bus, .other:
            BusFace(body: ink, face: face, mood: isAwake ? .awake : .asleep)
                .padding(diameter * 0.19)
        case .trolleybus: plain(.trolleybusFill)
        case .tram: plain(.tramFill)
        case .metro: plain(.trainFill)
        }
    }

    private func plain(_ icon: Icon) -> some View {
        Image(icon: icon)
            .resizable()
            .scaledToFit()
            .foregroundStyle(ink)
            .padding(diameter * 0.24)
    }
}
