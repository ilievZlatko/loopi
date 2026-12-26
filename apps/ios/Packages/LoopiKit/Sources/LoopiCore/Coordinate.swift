import Foundation

/// A point on the map, in degrees.
public struct Coordinate: Hashable, Codable, Sendable {
    public let latitude: Double
    public let longitude: Double

    public init(latitude: Double, longitude: Double) {
        self.latitude = latitude
        self.longitude = longitude
    }

    /// In a straight line. Exact enough within a city.
    public func metres(to other: Coordinate) -> Double {
        let metresPerDegree = 111_195.0
        let north = (other.latitude - latitude) * metresPerDegree
        let middle = (latitude + other.latitude) / 2 * .pi / 180
        let east = (other.longitude - longitude) * metresPerDegree * cos(middle)
        return (north * north + east * east).squareRoot()
    }
}
