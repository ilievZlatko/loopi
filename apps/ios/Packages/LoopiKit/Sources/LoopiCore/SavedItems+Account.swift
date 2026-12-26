/// The rules for keeping a phone and an account the same. The phone remembers
/// what the account had the last time (`last`), so it can tell what the rider
/// removed here from what another phone added.
extension SavedItems {
    public func changes(since last: AccountItems) -> SavedChanges {
        var changes = SavedChanges()
        changes.addedLines = lines.map(\.id).filter { !last.lines.contains($0) }
        changes.removedLines = last.lines.filter { !contains(line: $0) }
        // A pole can have several ids, and phones can know it under different ones.
        changes.addedStops =
            stops
            .filter { stop in !last.stops.contains { stop.ids.contains($0) } }
            .map(\.id)
        changes.removedStops = last.stops.filter { !contains(stop: [$0]) }
        changes.putPlaces = places.filter { !last.places.contains($0) }
        changes.removedPlaces = last.places.map(\.id).filter { id in
            !places.contains { $0.id == id }
        }
        return changes
    }

    /// The lines and stops of an account that this phone doesn't know.
    public func unknown(in account: AccountItems) -> (lines: [Line.ID], stops: [Stop.ID]) {
        (
            account.lines.filter { !contains(line: $0) },
            account.stops.filter { !contains(stop: [$0]) }
        )
    }

    /// Before the first time with an account: nothing of either gets lost. Where
    /// both have a home, the account's stays the home, and the phone's becomes a
    /// place of its own, called by its address.
    public mutating func makeRoom(for account: AccountItems) {
        for place in places {
            let isTaken =
                place.kind.isOnlyOne && account.places.contains { $0.kind == place.kind }
            let other = isTaken ? place.asOther : place
            if account.places.contains(where: {
                $0.id == place.id || $0.isSame(as: place) || $0.isSame(as: other)
            }) {
                remove(place.id)
            } else if isTaken {
                put(other)
            }
        }
    }

    /// Takes over what the account has now.
    /// - Parameters:
    ///   - sent: What was here when we asked. What the rider has changed since
    ///     then stays, for the next time. Empty the first time.
    ///   - known: The lines and stops that are new here.
    /// - Returns: What to compare with the next time. A line or stop that nobody
    ///   knows isn't in it: we don't show it, but it isn't ours to remove.
    public mutating func take(
        _ account: AccountItems, sent: SavedItems, known: KnownItems
    ) -> AccountItems {
        AccountItems(
            lines: takeLines(account.lines, sent: sent, known: known),
            stops: takeStops(account.stops, sent: sent, known: known),
            places: takePlaces(account.places, sent: sent))
    }

    private mutating func takeLines(_ ids: [Line.ID], sent: SavedItems, known: KnownItems)
        -> [Line.ID]
    {
        var taken: [Line] = []
        var last: [Line.ID] = []
        for id in ids {
            if let line = lines.first(where: { $0.id == id }) {
                taken.append(line)
            } else if !sent.contains(line: id) {
                guard let line = known.line(id) else { continue }
                taken.append(line)
            }
            last.append(id)
        }
        let isNew = { (line: Line) in !ids.contains(line.id) && !sent.contains(line: line.id) }
        replaceLines(with: taken + lines.filter(isNew))
        return last
    }

    private mutating func takeStops(_ ids: [Stop.ID], sent: SavedItems, known: KnownItems)
        -> [Stop.ID]
    {
        var taken: [SavedStop] = []
        var last: [Stop.ID] = []
        for id in ids {
            if taken.contains(where: { $0.ids.contains(id) }) {
                // Another id of a pole we have already.
            } else if let stop = stops.first(where: { $0.ids.contains(id) }) {
                taken.append(stop)
            } else if !sent.contains(stop: [id]) {
                guard let stop = known.stop(id) else { continue }
                taken.append(stop)
            }
            last.append(id)
        }
        let isNew = { (stop: SavedStop) in
            !ids.contains { stop.ids.contains($0) } && !sent.contains(stop: stop.ids)
        }
        replaceStops(with: taken + stops.filter(isNew))
        return last
    }

    private mutating func takePlaces(_ theirs: [SavedPlace], sent: SavedItems) -> [SavedPlace] {
        let before = { (id: SavedPlace.ID) in sent.places.first { $0.id == id } }
        let changedSince = places.filter { before($0.id) != $0 }
        let removedSince = sent.places.map(\.id).filter { id in
            !places.contains { $0.id == id }
        }
        replacePlaces(with: theirs.filter { !removedSince.contains($0.id) })
        for place in changedSince { put(place) }
        return theirs
    }
}

extension SavedPlace {
    /// No longer the home or the work, and called by its address.
    fileprivate var asOther: SavedPlace {
        SavedPlace(
            id: id, kind: .other, name: address.isEmpty ? name : address, address: address,
            location: location, cityID: cityID)
    }

    /// The same place, saved on two phones. Two searches can put it some metres apart.
    fileprivate func isSame(as other: SavedPlace) -> Bool {
        kind == other.kind && (kind.isOnlyOne || name == other.name)
            && location.metres(to: other.location) < 100
    }
}
