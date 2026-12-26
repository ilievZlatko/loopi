import Foundation
import LoopiCore

/// Where the map has to go. Each one is a new request, so the same place twice
/// brings the rider back there.
public struct MapFocus: Equatable, Sendable {
    /// The place in the middle, or everything that has to be on the screen.
    let places: [Coordinate]
    let isGliding: Bool
    private let id = UUID()

    /// - Parameter isGliding: whether the map moves there or is there at once, as
    ///   for another city: too far to glide.
    public init(on center: Coordinate, isGliding: Bool = false) {
        places = [center]
        self.isGliding = isGliding
    }

    /// Far enough away to see all of `places`.
    public init(showing places: [Coordinate]) {
        self.places = places
        isGliding = true
    }
}
