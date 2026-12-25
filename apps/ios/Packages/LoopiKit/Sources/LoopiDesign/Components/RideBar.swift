import SwiftUI

/// The one progress bar of the app: a soft tube with the bus riding inside.
/// Solid coral is live, a dashed outline is timetable.
///
/// VoiceOver skips it. The words beside it say how far the ride is.
public struct RideBar: View {
    private let progress: Double
    private let stops: [Double]
    private let isLive: Bool

    /// - Parameters:
    ///   - progress: How much of the ride is done, from 0 to 1.
    ///   - stops: Where the stops still ahead are, from 0 to 1.
    ///   - isLive: Whether the bus's place comes from live data.
    public init(progress: Double, stops: [Double] = [1], isLive: Bool) {
        self.progress = progress
        self.stops = stops
        self.isLive = isLive
    }

    public var body: some View {
        Capsule()
            .fill(.mapLand)
            .strokeBorder(.surfaceEdge, lineWidth: 1.25)
            .frame(height: RideBarLayout.height)
            .overlay {
                GeometryReader { geometry in
                    RideBarContent(
                        layout: RideBarLayout(width: geometry.size.width, progress: progress),
                        stops: stops, isLive: isLive)
                }
            }
            .animation(.smooth, value: progress)
            .accessibilityHidden(true)
    }
}
