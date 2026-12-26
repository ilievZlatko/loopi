import SwiftUI

/// A stop on the map: someone waiting under a shelter, or from far away only a
/// small square. Never a bus: that's what moves.
public struct StopMarker: View {
    public enum Place {
        case near, far
    }

    private let place: Place

    public init(_ place: Place) {
        self.place = place
    }

    public var body: some View {
        let isNear = place == .near
        let side: CGFloat = isNear ? 38 : 18
        RoundedRectangle(cornerRadius: isNear ? Radius.stop : 6)
            .fill(.actionGo)
            .strokeBorder(.actionGot, lineWidth: 2.5)
            .auraShadow(isNear ? .stop : .stopFar)
            .overlay {
                if isNear {
                    Image(icon: .busStop)
                        .resizable()
                        .foregroundStyle(.actionGot)
                        .frame(width: 24, height: 24)
                }
            }
            .frame(width: side, height: side)
    }
}
