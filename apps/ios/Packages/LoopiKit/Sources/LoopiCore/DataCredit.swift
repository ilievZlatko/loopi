import Foundation

/// Who publishes a city's data.
public struct DataCredit: Hashable, Codable, Sendable {
    public let name: String
    public let address: URL?

    public init(name: String, address: URL?) {
        self.name = name
        self.address = address
    }
}
