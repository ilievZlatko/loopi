/// What the rider changed on this phone since it last heard from the account.
public struct SavedChanges: Equatable, Sendable {
    public var addedLines: [Line.ID] = []
    public var removedLines: [Line.ID] = []
    public var addedStops: [Stop.ID] = []
    public var removedStops: [Stop.ID] = []
    /// New ones, and changed ones as they are now.
    public var putPlaces: [SavedPlace] = []
    public var removedPlaces: [SavedPlace.ID] = []

    public init() {}

    public var isEmpty: Bool { self == SavedChanges() }
}
