import CoreGraphics

/// Where things are inside the ride bar. The bus never leaves the tube, and a
/// stop it has reached is gone.
struct RideBarLayout {
    static let height: CGFloat = 36
    static let bus: CGFloat = 27
    static let stop: CGFloat = 15
    /// Between the end of the tube and the last stop.
    private static let end: CGFloat = 10.5

    let width: CGFloat
    let progress: Double

    /// The coral part: at the start just the bus in its circle, at the end the whole tube.
    var travelled: CGFloat {
        Self.height + (width - Self.height) * min(max(progress, 0), 1)
    }

    /// The bus's centre.
    var busCenter: CGFloat {
        travelled - (Self.height - Self.bus) / 2 - Self.bus / 2 - 2
    }

    /// A stop's centre, or nil when the bus covers or has passed it.
    func center(ofStop place: Double) -> CGFloat? {
        let first = Self.height / 2
        let last = width - Self.end - Self.stop / 2
        let center = first + (last - first) * min(max(place, 0), 1)
        return center - Self.stop / 2 >= travelled ? center : nil
    }
}
