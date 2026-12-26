import Foundation

/// A place the rider goes to often.
public struct SavedPlace: Identifiable, Hashable, Codable, Sendable {
    /// What it is to the rider. The raw value is what the API calls it.
    public enum Kind: String, CaseIterable, Codable, Sendable {
        case home, work, school, gym
        /// Any other place, under a name of the rider's own.
        case other

        /// A newer version of the app can know more kinds.
        public init(from decoder: any Decoder) throws {
            let word = try decoder.singleValueContainer().decode(String.self)
            self = Kind(rawValue: word) ?? .other
        }

        /// A rider has one home, but any number of other places.
        public var isOnlyOne: Bool { self != .other }
    }

    public let id: UUID
    public let kind: Kind
    /// The rider's name for it. The app has its own word for every kind but `other`.
    public let name: String
    /// Where it is, in words. Can be empty.
    public let address: String
    public let location: Coordinate
    public let cityID: City.ID

    /// The API takes no longer names.
    public static let longestName = 60

    public init(
        id: UUID = UUID(), kind: Kind, name: String, address: String, location: Coordinate,
        cityID: City.ID
    ) {
        self.id = id
        self.kind = kind
        self.name = String(
            name.trimmingCharacters(in: .whitespacesAndNewlines).prefix(Self.longestName))
        self.address = address
        self.location = location
        self.cityID = cityID
    }

    /// Without a name the rider couldn't tell it from the others.
    public var isComplete: Bool { !name.isEmpty }
}
