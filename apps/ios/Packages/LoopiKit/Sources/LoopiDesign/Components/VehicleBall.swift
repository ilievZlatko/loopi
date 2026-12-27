import LoopiCore
import SwiftUI

/// The rider's vehicle in a small ball in the Dynamic Island: coral when it is
/// live, a dashed ring by the timetable.
public struct VehicleBall: View {
    private let mode: VehicleMode
    private let isLive: Bool
    private let diameter: CGFloat

    public init(_ mode: VehicleMode, isLive: Bool, diameter: CGFloat) {
        self.mode = mode
        self.isLive = isLive
        self.diameter = diameter
    }

    public var body: some View {
        VehiclePicture(
            mode: mode, ink: isLive ? .rideOn : .textInk, face: isLive ? .rideFill : .mapLand,
            isAwake: isLive, diameter: diameter
        )
        .frame(width: diameter, height: diameter)
        .background {
            if isLive {
                Circle().fill(.rideFill)
            } else {
                Circle().strokeBorder(.textInk, style: StrokeStyle(lineWidth: 1.5, dash: [2, 3]))
            }
        }
        .accessibilityHidden(true)
    }
}
