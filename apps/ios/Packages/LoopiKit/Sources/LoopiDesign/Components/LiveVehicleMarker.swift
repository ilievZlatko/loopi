import LoopiCore
import SwiftUI

/// A vehicle with a live position on the map, with its line: the only thing in lime.
public struct LiveVehicleMarker: View {
    /// Across the ball, without the line's number.
    public static let diameter: CGFloat = 54

    private let mode: VehicleMode
    private let line: String

    public init(_ mode: VehicleMode, line: String) {
        self.mode = mode
        self.line = line
    }

    public var body: some View {
        VehiclePicture(
            mode: mode, ink: .rideOn, face: .busLive, diameter: Self.diameter
        )
        // The number covers the lower edge.
        .offset(y: -2)
        .frame(width: Self.diameter, height: Self.diameter)
        .background {
            Circle()
                .fill(.busLive)
                .strokeBorder(.rideOn, lineWidth: 2.5)
                .auraShadow(.bus)
        }
        .overlay(alignment: .top) {
            LineNumber(line, on: .bus)
                .padding(.top, Self.diameter - 7)
        }
    }
}
