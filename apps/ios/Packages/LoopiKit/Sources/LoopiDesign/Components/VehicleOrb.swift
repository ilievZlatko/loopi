import LoopiCore
import SwiftUI

/// A vehicle on its way, in a ball. In glass with its eyes open it is live; in
/// a dashed ring, asleep, it is only in the timetable. A word beside it says so
/// too: VoiceOver skips the ball.
public struct VehicleOrb: View {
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
            mode: mode, ink: .actionGo, face: .actionGot, isAwake: isLive,
            diameter: diameter
        )
        .frame(width: diameter, height: diameter)
        .background {
            if isLive {
                Color.clear.glass(.clear, in: .circle)
            } else {
                Circle()
                    .strokeBorder(
                        .textInk, style: StrokeStyle(lineWidth: 1.75, dash: [3, 5]))
            }
        }
        .accessibilityHidden(true)
    }
}
