import LoopiCore
import SwiftUI

/// The ride bar upright, on the page of a running trip: the vehicle rides down to
/// where the rider gets off. Coral when we know where it is, a dashed outline by
/// the timetable.
///
/// It fills its frame. VoiceOver skips it: the words beside it say it all.
public struct TripRail: View {
    public static let width: CGFloat = 96
    /// How much of the bar the vehicle takes, at least.
    public static let vehicle: CGFloat = 112

    private let mode: VehicleMode
    private let isLive: Bool
    private let bottom: CGFloat
    private let stops: [CGFloat]

    /// - Parameters:
    ///   - bottom: How far from the top the vehicle's part ends.
    ///   - stops: The middles of the stops ahead, from the top. The last one is
    ///     where the rider gets off.
    public init(_ mode: VehicleMode, isLive: Bool, bottom: CGFloat, stops: [CGFloat]) {
        self.mode = mode
        self.isLive = isLive
        self.bottom = bottom
        self.stops = stops
    }

    public var body: some View {
        let shape = RoundedRectangle(cornerRadius: Self.width / 2)
        shape
            .fill(.mapLand)
            .strokeBorder(.surfaceEdge, lineWidth: 1.25)
            .overlay(alignment: .top) {
                travelled
                    .frame(height: max(bottom, Self.vehicle))
                    .overlay(alignment: .bottom) {
                        VehiclePicture(
                            mode: mode, ink: isLive ? .rideOn : .textInk,
                            face: isLive ? .rideFill : .mapLand, isAwake: isLive,
                            diameter: Self.width
                        )
                        .frame(width: Self.width, height: Self.width)
                        .padding(.bottom, Space.xs)
                    }
            }
            .overlay(alignment: .top) {
                ForEach(stops, id: \.self) { stop in
                    let size: CGFloat = stop == stops.last ? 24 : 13
                    Circle()
                        .fill(.textInk)
                        .frame(width: size, height: size)
                        .offset(y: stop - size / 2)
                }
            }
            .frame(width: Self.width)
            .accessibilityHidden(true)
    }

    @ViewBuilder private var travelled: some View {
        let shape = RoundedRectangle(cornerRadius: Self.width / 2)
        if isLive {
            shape
                .fill(.rideFill)
                .overlay {
                    // Paler where the ride began.
                    shape.fill(
                        LinearGradient(
                            colors: [.white.opacity(0.5), .white.opacity(0)],
                            startPoint: .top, endPoint: .bottom))
                }
        } else {
            shape.strokeBorder(.textInk, style: StrokeStyle(lineWidth: 2, dash: [4, 5]))
        }
    }
}
