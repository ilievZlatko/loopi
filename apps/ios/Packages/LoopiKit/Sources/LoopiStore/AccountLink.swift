import LoopiCore

/// The account that the saved items belong to as well.
struct AccountLink: Equatable, Codable {
    let riderID: Rider.ID
    /// What the account had the last time. `nil` before the first time.
    var last: AccountItems?
}
