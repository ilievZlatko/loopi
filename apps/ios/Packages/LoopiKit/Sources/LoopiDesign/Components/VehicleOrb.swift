import SwiftUI

/// A vehicle on its way, in a ball. In glass with its eyes open it is live; in
/// a dashed ring, asleep, it is only in the timetable. A word beside it says so
/// too: VoiceOver skips the ball.
public struct VehicleOrb: View {
    public enum Vehicle: Sendable {
        case bus, trolleybus, tram, metro
    }

    private let vehicle: Vehicle
    private let isLive: Bool
    private let diameter: CGFloat

    public init(_ vehicle: Vehicle, isLive: Bool, diameter: CGFloat) {
        self.vehicle = vehicle
        self.isLive = isLive
        self.diameter = diameter
    }

    public var body: some View {
        picture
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

    @ViewBuilder private var picture: some View {
        switch vehicle {
        case .bus:
            BusFace(body: .actionGo, face: .actionGot, isAwake: isLive)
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
            .foregroundStyle(.actionGo)
            .padding(diameter * 0.24)
    }
}
