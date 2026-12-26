/// The lines and stops of the cities we asked, to know what the ids in an
/// account stand for.
public struct KnownItems: Sendable {
    private var lines: [Line.ID: Line] = [:]
    private var poles: [City.ID: StopPoles] = [:]

    public init() {}

    public mutating func add(_ lines: [Line]) {
        for line in lines { self.lines[line.id] = line.withoutNews }
    }

    public mutating func add(_ stops: [Stop], of city: City.ID) {
        poles[city] = StopPoles(stops)
    }

    func line(_ id: Line.ID) -> Line? { lines[id] }

    func stop(_ id: Stop.ID) -> SavedStop? {
        guard let poles = poles[City.id(of: id)], let stop = poles.stop(id) else { return nil }
        return SavedStop(stop: stop, ids: poles.ids(of: stop.id))
    }
}
