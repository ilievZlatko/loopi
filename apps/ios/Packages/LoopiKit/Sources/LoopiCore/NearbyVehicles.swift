import Foundation

/// The live vehicles around a point.
public struct NearbyVehicles: Hashable, Sendable {
    /// The city the point is in.
    public let cityID: City.ID
    /// Whether the city has live positions at all now. Without them, no vehicles
    /// says nothing about the streets.
    public let isLive: Bool
    /// The nearest first.
    public let vehicles: [Vehicle]

    public init(cityID: City.ID, isLive: Bool, vehicles: [Vehicle]) {
        self.cityID = cityID
        self.isLive = isLive
        self.vehicles = vehicles
    }
}
