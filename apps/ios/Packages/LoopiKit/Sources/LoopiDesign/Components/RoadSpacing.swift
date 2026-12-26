import CoreGraphics

/// Finds room for things that stand along a road, each as near as possible to
/// the place it wants, without two of them on top of each other.
struct RoadSpacing {
    static let gap: CGFloat = Space.xs

    let heights: [CGFloat]

    /// The shortest road with room for all of them.
    var shortest: CGFloat {
        heights.reduce(0, +) + CGFloat(max(0, heights.count - 1)) * Self.gap
    }

    /// Their centres, measured from the near end. The nearest comes first.
    func centers(wanted: [CGFloat], length: CGFloat) -> [CGFloat] {
        var centers = wanted
        // Outwards: each one keeps clear of the one before it.
        var edge: CGFloat = 0
        for index in heights.indices {
            let half = heights[index] / 2
            centers[index] = max(centers[index], edge + half)
            edge = centers[index] + half + Self.gap
        }
        // And back, if that pushed the last ones over the far end.
        edge = max(length, shortest)
        for index in heights.indices.reversed() {
            let half = heights[index] / 2
            centers[index] = min(centers[index], edge - half)
            edge = centers[index] - half - Self.gap
        }
        return centers
    }
}
