import LoopiCore

/// Leads to the page of a line.
struct LinePage: Hashable {
    let lineID: Line.ID
    /// The way to show first, if it matters.
    let direction: LineDirection.ID?
    let city: City
}
