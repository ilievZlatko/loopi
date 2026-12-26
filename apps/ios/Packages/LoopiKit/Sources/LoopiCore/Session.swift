import Foundation

/// What shows the API who is asking. Never log it.
public struct Session: Equatable, Codable, Sendable {
    public let accessToken: String
    /// After this the refresh token gets a new one.
    public let accessEnds: Date
    /// Works once.
    public let refreshToken: String
    public let rider: Rider

    public init(accessToken: String, accessEnds: Date, refreshToken: String, rider: Rider) {
        self.accessToken = accessToken
        self.accessEnds = accessEnds
        self.refreshToken = refreshToken
        self.rider = rider
    }

    public func with(_ rider: Rider) -> Session {
        Session(
            accessToken: accessToken, accessEnds: accessEnds, refreshToken: refreshToken,
            rider: rider)
    }
}

/// Where the session is between two starts of the app.
public protocol SessionVault: Sendable {
    func read() -> Session?
    /// `nil` forgets it.
    func write(_ session: Session?)
}
