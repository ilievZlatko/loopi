import SwiftUI

/// Where the rider is on the map.
public struct RiderMarker: View {
    public init() {}

    public var body: some View {
        Circle()
            .fill(.rideFill)
            .strokeBorder(.rideOn, lineWidth: 2.5)
            .frame(width: 22, height: 22)
            .padding(21)
            .background(.mapYou, in: .circle)
    }
}
