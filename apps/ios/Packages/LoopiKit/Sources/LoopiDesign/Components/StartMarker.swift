import SwiftUI

/// Where a journey starts on the map, when that isn't where the rider is.
public struct StartMarker: View {
    public init() {}

    public var body: some View {
        Circle()
            .fill(.rideFill)
            .strokeBorder(.rideOn, lineWidth: 2.5)
            .frame(width: 22, height: 22)
    }
}
