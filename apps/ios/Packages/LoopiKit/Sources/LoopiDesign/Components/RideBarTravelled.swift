import SwiftUI

struct RideBarTravelled: View {
    let isLive: Bool

    var body: some View {
        if isLive {
            Capsule()
                .fill(.rideFill)
                .overlay {
                    // Paler where the ride began.
                    Capsule().fill(
                        LinearGradient(
                            colors: [.white.opacity(0.5), .white.opacity(0)],
                            startPoint: .leading, endPoint: .trailing))
                }
        } else {
            Capsule()
                .strokeBorder(.textInk, style: StrokeStyle(lineWidth: 2, dash: [4, 5]))
        }
    }
}
