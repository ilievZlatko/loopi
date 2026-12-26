import Foundation
import LoopiCore

/// Where the map has to go. Each one is a new request, so the same place twice
/// brings the rider back there.
public struct MapFocus: Equatable, Sendable {
    let center: Coordinate
    let isGliding: Bool
    private let id = UUID()

    /// - Parameter isGliding: whether the map moves there or is there at once, as
    ///   for another city: too far to glide.
    public init(on center: Coordinate, isGliding: Bool = false) {
        self.center = center
        self.isGliding = isGliding
    }
}
