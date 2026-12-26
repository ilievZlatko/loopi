import CoreGraphics

/// Where things are inside the ride bar that stands beside a line's stops.
struct LineRailLayout {
    static let width: CGFloat = 38
    static let bus: CGFloat = 27
    static let stop: CGFloat = 8
    static let largeStop: CGFloat = 15
    /// Of the tube, above the first stop and below the last.
    private static let end: CGFloat = 20

    /// The middle of each stop's row, from the top.
    let stops: [CGFloat]

    var top: CGFloat { (stops.first ?? 0) - Self.end }
    var bottom: CGFloat { (stops.last ?? 0) + Self.end }

    /// The middle of a vehicle on its way to a stop: halfway from the one before.
    func vehicle(before index: Int) -> CGFloat? {
        guard stops.indices.contains(index) else { return nil }
        return index == 0 ? stops[0] : (stops[index - 1] + stops[index]) / 2
    }

    /// Where the coral ends, just below the vehicle.
    func travelled(before index: Int) -> CGFloat? {
        vehicle(before: index).map { $0 + Self.end }
    }
}
