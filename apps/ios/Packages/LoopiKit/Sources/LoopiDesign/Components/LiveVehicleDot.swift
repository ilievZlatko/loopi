import SwiftUI

/// A live vehicle from far away, where a number has no room.
public struct LiveVehicleDot: View {
    public init() {}

    public var body: some View {
        Circle()
            .fill(.busLive)
            .strokeBorder(.rideOn, lineWidth: 2.5)
            .frame(width: 16, height: 16)
    }
}
