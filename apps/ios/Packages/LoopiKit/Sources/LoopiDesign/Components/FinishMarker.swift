import SwiftUI

/// Where a journey ends on the map.
public struct FinishMarker: View {
    public init() {}

    public var body: some View {
        Circle()
            .fill(.rideFill)
            .strokeBorder(.rideOn, lineWidth: 2.5)
            .frame(width: 42, height: 42)
            .overlay {
                Image(icon: .flagCheckeredFill)
                    .resizable()
                    .foregroundStyle(.rideOn)
                    .frame(width: 22, height: 22)
            }
            .auraShadow(.stop)
    }
}
